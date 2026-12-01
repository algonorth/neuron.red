<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use PragmaRX\Google2FA\Google2FA;
use Tests\TestCase;

class TwoFactorTest extends TestCase
{
    use RefreshDatabase;

    /**
     * A user with confirmed 2FA and a real TOTP secret (via the factory's
     * withTwoFactor state), so tests can generate genuinely valid codes.
     *
     * @return array{0: User, 1: string} user + plaintext secret
     */
    private function twoFactorUser(array $recoveryCodes = ['alpha-code-1', 'bravo-code-2']): array
    {
        $secret = (new Google2FA)->generateSecretKey();

        $user = User::factory()->withTwoFactor($secret, $recoveryCodes)->create();

        return [$user, $secret];
    }

    private function validCode(string $secret): string
    {
        return (new Google2FA)->getCurrentOtp($secret);
    }

    // ── Login challenge ─────────────────────────────────────────────────

    public function test_web_challenge_accepts_a_valid_totp_code(): void
    {
        [$user, $secret] = $this->twoFactorUser();

        $response = $this->asSpa()
            ->withSession(['login.id' => $user->id])
            ->postJson('/api/two-factor-challenge', ['code' => $this->validCode($secret)]);

        $response->assertOk()->assertJsonPath('user.id', $user->id);
        $this->assertAuthenticatedAs($user, 'web');
    }

    public function test_web_challenge_rejects_an_invalid_code(): void
    {
        [$user] = $this->twoFactorUser();

        $this->asSpa()
            ->withSession(['login.id' => $user->id])
            ->postJson('/api/two-factor-challenge', ['code' => '000000'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('code');

        $this->assertGuest('web');
    }

    public function test_remember_me_survives_the_challenge(): void
    {
        [$user, $secret] = $this->twoFactorUser();

        // login.remember is stashed by the login step when the user ticked
        // "remember me"; passing the challenge must still honor it.
        $this->asSpa()
            ->withSession(['login.id' => $user->id, 'login.remember' => true])
            ->postJson('/api/two-factor-challenge', ['code' => $this->validCode($secret)])
            ->assertOk()
            ->assertCookieNotExpired(Auth::guard('web')->getRecallerName());
    }

    public function test_no_recaller_cookie_after_the_challenge_without_remember_me(): void
    {
        [$user, $secret] = $this->twoFactorUser();

        $this->asSpa()
            ->withSession(['login.id' => $user->id, 'login.remember' => false])
            ->postJson('/api/two-factor-challenge', ['code' => $this->validCode($secret)])
            ->assertOk()
            ->assertCookieMissing(Auth::guard('web')->getRecallerName());
    }

    public function test_mobile_challenge_exchanges_the_token_exactly_once(): void
    {
        [$user, $secret] = $this->twoFactorUser();
        $challenge = Str::random(40);
        Cache::put("two_factor_challenge:{$challenge}", $user->id, now()->addMinutes(5));

        $response = $this->postJson('/api/two-factor-challenge', [
            'challenge' => $challenge,
            'code' => $this->validCode($secret),
        ]);

        $response->assertOk()->assertJsonStructure(['token', 'user']);
        $this->assertSame(1, $user->tokens()->count());

        // The challenge token is single-use: consumed on success.
        $this->assertNull(Cache::get("two_factor_challenge:{$challenge}"));
    }

    public function test_mobile_challenge_rejects_an_unknown_or_expired_token(): void
    {
        $this->postJson('/api/two-factor-challenge', [
            'challenge' => 'not-a-real-challenge',
            'code' => '000000',
        ])->assertStatus(422)->assertJsonValidationErrors('code');
    }

    public function test_recovery_code_logs_in_and_is_consumed(): void
    {
        [$user] = $this->twoFactorUser(['alpha-code-1', 'bravo-code-2']);

        $this->asSpa()
            ->withSession(['login.id' => $user->id])
            ->postJson('/api/two-factor-challenge', ['recovery_code' => 'alpha-code-1'])
            ->assertOk();

        // Consumed means replaced with a fresh code, not just deleted.
        $codes = $user->fresh()->recoveryCodes();
        $this->assertNotContains('alpha-code-1', $codes);
        $this->assertContains('bravo-code-2', $codes);
        $this->assertCount(2, $codes);

        // Reuse must fail.
        $this->asSpa()
            ->withSession(['login.id' => $user->id])
            ->postJson('/api/two-factor-challenge', ['recovery_code' => 'alpha-code-1'])
            ->assertStatus(422);
    }

    // ── Enrollment & management ─────────────────────────────────────────

    public function test_enabling_requires_the_current_password(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/user/two-factor-authentication', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('current_password');

        $this->postJson('/api/user/two-factor-authentication', [
            'current_password' => 'wrong-password',
        ])->assertStatus(422)->assertJsonValidationErrors('current_password');
    }

    public function test_enable_then_confirm_yields_recovery_codes(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $enable = $this->postJson('/api/user/two-factor-authentication', [
            'current_password' => 'password',
        ]);

        $enable->assertOk()->assertJsonStructure(['svg', 'secret', 'url']);

        $this->assertNull($user->fresh()->two_factor_confirmed_at);

        // The response exposes the plaintext secret (manual entry) and the
        // otpauth:// deep link alongside the QR.
        $secret = decrypt($user->fresh()->two_factor_secret);
        $this->assertSame($secret, $enable->json('secret'));
        $this->assertStringStartsWith('otpauth://totp/', $enable->json('url'));
        $response = $this->postJson('/api/user/confirmed-two-factor-authentication', [
            'code' => $this->validCode($secret),
        ]);

        $response->assertOk();
        $this->assertNotEmpty($response->json('recovery_codes'));
        $this->assertNotNull($user->fresh()->two_factor_confirmed_at);
    }

    public function test_confirm_rejects_a_wrong_code(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/user/two-factor-authentication', [
            'current_password' => 'password',
        ])->assertOk();

        $this->postJson('/api/user/confirmed-two-factor-authentication', [
            'code' => '000000',
        ])->assertStatus(422);

        $this->assertNull($user->fresh()->two_factor_confirmed_at);
    }

    public function test_disabling_clears_the_secret(): void
    {
        [$user] = $this->twoFactorUser();
        Sanctum::actingAs($user);

        $this->deleteJson('/api/user/two-factor-authentication', [
            'current_password' => 'password',
        ])->assertOk();

        $fresh = $user->fresh();
        $this->assertNull($fresh->two_factor_secret);
        $this->assertNull($fresh->two_factor_confirmed_at);
    }

    public function test_recovery_codes_are_guarded_by_password_and_enrollment(): void
    {
        // Without confirmed 2FA the endpoint must fail cleanly (422, not a
        // 500 from decrypting a null column).
        Sanctum::actingAs(User::factory()->create());
        $this->postJson('/api/user/two-factor-recovery-codes/view', [
            'current_password' => 'password',
        ])->assertStatus(422);

        [$user] = $this->twoFactorUser(['alpha-code-1', 'bravo-code-2']);
        Sanctum::actingAs($user);

        $this->postJson('/api/user/two-factor-recovery-codes/view', [
            'current_password' => 'wrong-password',
        ])->assertStatus(422)->assertJsonValidationErrors('current_password');

        $this->postJson('/api/user/two-factor-recovery-codes/view', [
            'current_password' => 'password',
        ])->assertOk()->assertExactJson(['recovery_codes' => ['alpha-code-1', 'bravo-code-2']]);
    }

    public function test_regenerating_replaces_all_recovery_codes(): void
    {
        [$user] = $this->twoFactorUser(['alpha-code-1', 'bravo-code-2']);
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/user/two-factor-recovery-codes/regenerate', [
            'current_password' => 'password',
        ]);

        $response->assertOk();
        $this->assertNotContains('alpha-code-1', $response->json('recovery_codes'));
        $this->assertNotEmpty($response->json('recovery_codes'));
    }

    public function test_enabling_and_confirming_are_rejected_once_two_factor_is_confirmed(): void
    {
        [$user, $secret] = $this->twoFactorUser();
        Sanctum::actingAs($user);

        // Must never re-disclose the active TOTP secret once confirmed.
        $this->postJson('/api/user/two-factor-authentication', [
            'current_password' => 'password',
        ])->assertStatus(422)->assertJsonMissingPath('secret');

        // Must never hand out recovery codes via confirm() once already confirmed.
        $this->postJson('/api/user/confirmed-two-factor-authentication', [
            'code' => $this->validCode($secret),
        ])->assertStatus(422)->assertJsonMissingPath('recovery_codes');
    }

    public function test_web_challenge_expires_after_five_minutes(): void
    {
        [$user, $secret] = $this->twoFactorUser();

        $this->asSpa()
            ->withSession([
                'login.id' => $user->id,
                'login.expires_at' => now()->subMinute()->getTimestamp(),
            ])
            ->postJson('/api/two-factor-challenge', ['code' => $this->validCode($secret)])
            ->assertStatus(422)
            ->assertJsonValidationErrors('code');

        $this->assertGuest('web');
    }

    public function test_totp_code_cannot_be_replayed_within_its_window(): void
    {
        [$user, $secret] = $this->twoFactorUser();
        $code = $this->validCode($secret);

        $first = Str::random(40);
        Cache::put("two_factor_challenge:{$first}", $user->id, now()->addMinutes(5));
        $this->postJson('/api/two-factor-challenge', [
            'challenge' => $first,
            'code' => $code,
        ])->assertOk();

        // Replaying the exact same TOTP code against a new challenge must fail.
        $second = Str::random(40);
        Cache::put("two_factor_challenge:{$second}", $user->id, now()->addMinutes(5));
        $this->postJson('/api/two-factor-challenge', [
            'challenge' => $second,
            'code' => $code,
        ])->assertStatus(422)->assertJsonValidationErrors('code');
    }

    public function test_mobile_two_factor_throttling_shares_one_bucket_across_fresh_challenges(): void
    {
        [$user] = $this->twoFactorUser();

        foreach (range(1, 5) as $attempt) {
            $challenge = Str::random(40);
            Cache::put("two_factor_challenge:{$challenge}", $user->id, now()->addMinutes(5));
            $this->postJson('/api/two-factor-challenge', [
                'challenge' => $challenge,
                'code' => '000000',
            ])->assertStatus(422);
        }

        // A brand-new challenge token for the same user still hits the same bucket.
        $sixth = Str::random(40);
        Cache::put("two_factor_challenge:{$sixth}", $user->id, now()->addMinutes(5));
        $this->postJson('/api/two-factor-challenge', [
            'challenge' => $sixth,
            'code' => '000000',
        ])->assertStatus(429);
    }
}
