<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use App\Notifications\QueuedResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Tests\TestCase;

class PasswordResetTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // The app default includes uncompromised(), which calls the HIBP API
        // during validation — a real network dependency tests must not have.
        PasswordRule::defaults(fn () => PasswordRule::min(8));
    }

    public function test_a_reset_link_can_be_requested(): void
    {
        Notification::fake();
        $user = User::factory()->create();

        $this->postJson('/api/forgot-password', ['email' => $user->email])->assertOk();

        Notification::assertSentTo($user, QueuedResetPassword::class);
    }

    public function test_unknown_emails_get_the_same_success_response(): void
    {
        Notification::fake();

        $response = $this->postJson('/api/forgot-password', ['email' => 'nobody@example.com']);

        // Anti-enumeration: the reply for an unknown email must be
        // indistinguishable from the real one, and no mail goes out.
        $response->assertOk()->assertJson(['message' => __(Password::RESET_LINK_SENT)]);
        Notification::assertNothingSent();
    }

    public function test_the_reset_link_points_at_the_frontend(): void
    {
        Notification::fake();
        $user = User::factory()->create();

        $this->postJson('/api/forgot-password', ['email' => $user->email]);

        Notification::assertSentTo($user, QueuedResetPassword::class, function (QueuedResetPassword $notification) use ($user) {
            $url = call_user_func($notification::$createUrlCallback, $user, $notification->token);

            return str_starts_with($url, config('app.frontend_url').'/reset-password?token=');
        });
    }

    public function test_resetting_changes_the_password_and_revokes_all_credentials(): void
    {
        $user = User::factory()->create(['remember_token' => 'original-remember-token']);
        $user->createToken('mobile');
        DB::table('sessions')->insert([
            'id' => Str::random(40),
            'user_id' => $user->id,
            'ip_address' => '127.0.0.1',
            'user_agent' => 'phpunit',
            'payload' => '',
            'last_activity' => now()->getTimestamp(),
        ]);

        $token = Password::createToken($user);

        $this->postJson('/api/reset-password', [
            'token' => $token,
            'email' => strtoupper($user->email),
            'password' => 'brand-new-secret-9',
            'password_confirmation' => 'brand-new-secret-9',
        ])->assertOk();

        $fresh = $user->fresh();
        $this->assertTrue(Hash::check('brand-new-secret-9', $fresh->password));
        $this->assertNotSame('original-remember-token', $fresh->remember_token);

        // Reset = account recovery: every existing token and session dies.
        $this->assertSame(0, $user->tokens()->count());
        $this->assertDatabaseMissing('sessions', ['user_id' => $user->id]);
    }

    public function test_an_invalid_token_is_rejected(): void
    {
        $user = User::factory()->create();

        $this->postJson('/api/reset-password', [
            'token' => 'not-a-real-token',
            'email' => $user->email,
            'password' => 'brand-new-secret-9',
            'password_confirmation' => 'brand-new-secret-9',
        ])->assertStatus(422);

        $this->assertTrue(Hash::check('password', $user->fresh()->password));
    }
}
