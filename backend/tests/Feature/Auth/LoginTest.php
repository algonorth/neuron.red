<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

class LoginTest extends TestCase
{
    use RefreshDatabase;

    public function test_web_login_creates_an_authenticated_session_and_no_token(): void
    {
        $user = User::factory()->create();

        $response = $this->asSpa()->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $response->assertOk()->assertJsonPath('user.email', $user->email);
        $this->assertAuthenticatedAs($user, 'web');
        $this->assertSame(0, $user->tokens()->count());
    }

    public function test_mobile_login_issues_a_working_bearer_token(): void
    {
        $user = User::factory()->create();

        $response = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $response->assertOk()->assertJsonStructure(['token', 'user']);
        $this->assertSame(1, $user->tokens()->count());

        $this->withHeader('Authorization', 'Bearer '.$response->json('token'))
            ->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('email', $user->email);
    }

    public function test_remember_me_issues_a_recaller_cookie(): void
    {
        $user = User::factory()->create();

        $this->asSpa()->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
            'remember' => true,
        ])->assertOk()->assertCookieNotExpired(Auth::guard('web')->getRecallerName());
    }

    public function test_no_recaller_cookie_without_remember_me(): void
    {
        $user = User::factory()->create();

        // 'remember' is optional and defaults off — existing clients that
        // never send it keep plain browser-lifetime sessions.
        $this->asSpa()->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertOk()->assertCookieMissing(Auth::guard('web')->getRecallerName());
    }

    public function test_login_rejects_bad_credentials(): void
    {
        $user = User::factory()->create();

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'wrong-password',
        ])->assertStatus(422)->assertJsonValidationErrors('email');

        $this->assertGuest('web');
    }

    public function test_user_serialization_never_exposes_secrets(): void
    {
        $user = User::factory()->create([
            'two_factor_secret' => encrypt('secret'),
            'two_factor_recovery_codes' => encrypt(json_encode(['a', 'b'])),
        ]);

        // 2FA not confirmed, so login succeeds directly with a user payload.
        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])
            ->assertOk()
            ->assertJsonMissingPath('user.password')
            ->assertJsonMissingPath('user.two_factor_secret')
            ->assertJsonMissingPath('user.two_factor_recovery_codes')
            ->assertJsonMissingPath('user.remember_token');
    }

    public function test_login_attempts_are_throttled_per_email_and_ip(): void
    {
        $user = User::factory()->create();

        foreach (range(1, 5) as $attempt) {
            $this->postJson('/api/login', [
                'email' => $user->email,
                'password' => 'wrong-password',
            ])->assertStatus(422);
        }

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'wrong-password',
        ])->assertStatus(429);

        // Keyed by email+IP: another account from the same IP has its own
        // bucket, so one attacker can't lock out unrelated logins.
        $other = User::factory()->create();
        $this->postJson('/api/login', [
            'email' => $other->email,
            'password' => 'wrong-password',
        ])->assertStatus(422);
    }

    public function test_two_factor_users_get_a_session_challenge_not_a_login(): void
    {
        $user = User::factory()->withTwoFactor()->create();

        $response = $this->asSpa()->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $response->assertOk()
            ->assertJson(['two_factor' => true])
            ->assertJsonMissingPath('user')
            ->assertJsonMissingPath('token');
        $this->assertGuest('web');
        $this->assertSame($user->id, session('login.id'));
    }

    public function test_remember_me_is_stashed_for_the_two_factor_challenge(): void
    {
        $user = User::factory()->withTwoFactor()->create();

        $this->asSpa()->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
            'remember' => true,
        ])->assertOk()->assertJson(['two_factor' => true]);

        // The challenge step consumes this to finish the remembered login.
        $this->assertTrue(session('login.remember'));
    }

    public function test_two_factor_users_get_a_challenge_token_on_mobile(): void
    {
        $user = User::factory()->withTwoFactor()->create();

        $response = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $response->assertOk()
            ->assertJson(['two_factor' => true])
            ->assertJsonStructure(['challenge'])
            ->assertJsonMissingPath('token');
        $this->assertSame(0, $user->tokens()->count());
        $this->assertSame(
            $user->id,
            Cache::get('two_factor_challenge:'.$response->json('challenge'))
        );
    }

    public function test_mobile_logout_revokes_the_current_token(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('mobile');

        $this->withHeader('Authorization', 'Bearer '.$token->plainTextToken)
            ->postJson('/api/logout')
            ->assertOk();

        $this->assertSame(0, $user->tokens()->count());
    }

    public function test_web_logout_ends_the_session(): void
    {
        $user = User::factory()->create();

        $this->asSpa()->actingAs($user)->postJson('/api/logout')->assertOk();

        $this->assertGuest('web');
    }
}
