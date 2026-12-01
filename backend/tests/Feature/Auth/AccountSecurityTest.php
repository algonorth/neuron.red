<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use App\Notifications\QueuedVerifyEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AccountSecurityTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // Avoid the HIBP network call inside uncompromised() — see
        // PasswordResetTest for the same override.
        PasswordRule::defaults(fn () => PasswordRule::min(8));
    }

    private function seedSession(User $user): string
    {
        $id = Str::random(40);

        DB::table('sessions')->insert([
            'id' => $id,
            'user_id' => $user->id,
            'ip_address' => '127.0.0.1',
            'user_agent' => 'phpunit',
            'payload' => '',
            'last_activity' => now()->getTimestamp(),
        ]);

        return $id;
    }

    // ── Password update ─────────────────────────────────────────────────

    public function test_password_update_requires_the_current_password(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->putJson('/api/user/password', [
            'current_password' => 'wrong-password',
            'password' => 'brand-new-secret-9',
            'password_confirmation' => 'brand-new-secret-9',
        ])->assertStatus(422)->assertJsonValidationErrors('current_password');
    }

    public function test_password_update_revokes_every_other_credential_but_keeps_the_current_one(): void
    {
        $user = User::factory()->create();
        $current = $user->createToken('mobile');
        $other = $user->createToken('mobile');
        $this->seedSession($user);

        $this->withHeader('Authorization', 'Bearer '.$current->plainTextToken)
            ->putJson('/api/user/password', [
                'current_password' => 'password',
                'password' => 'brand-new-secret-9',
                'password_confirmation' => 'brand-new-secret-9',
            ])->assertOk();

        // A hijacker's stolen token/session must not survive the password
        // change — but the client that just proved the password keeps going.
        $remaining = $user->tokens()->pluck('id');
        $this->assertTrue($remaining->contains($current->accessToken->id));
        $this->assertFalse($remaining->contains($other->accessToken->id));
        $this->assertDatabaseMissing('sessions', ['user_id' => $user->id]);
    }

    // ── Email change (profile information) ──────────────────────────────

    public function test_changing_email_requires_the_current_password(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $payload = [
            'name' => $user->name,
            'handle' => $user->handle,
            'email' => 'new-address@example.com',
        ];

        $this->putJson('/api/user/profile-information', $payload)
            ->assertStatus(422)
            ->assertJsonValidationErrors('current_password');

        $this->putJson('/api/user/profile-information', $payload + [
            'current_password' => 'wrong-password',
        ])->assertStatus(422)->assertJsonValidationErrors('current_password');

        $this->assertSame($user->email, $user->fresh()->email);
    }

    public function test_changing_email_resets_verification_and_notifies(): void
    {
        Notification::fake();
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->putJson('/api/user/profile-information', [
            'name' => $user->name,
            'handle' => $user->handle,
            'email' => 'new-address@example.com',
            'current_password' => 'password',
        ])->assertOk();

        $fresh = $user->fresh();
        $this->assertSame('new-address@example.com', $fresh->email);
        $this->assertNull($fresh->email_verified_at);
        Notification::assertSentTo($fresh, QueuedVerifyEmail::class);
    }

    public function test_name_and_handle_changes_need_no_password(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->putJson('/api/user/profile-information', [
            'name' => 'New Name',
            'handle' => 'newhandle',
            'email' => $user->email,
        ])->assertOk();

        $this->assertSame('New Name', $user->fresh()->name);
        $this->assertSame('newhandle', $user->fresh()->handle);
    }

    // ── Session & device management ─────────────────────────────────────

    public function test_sessions_index_lists_devices_and_digested_browser_sessions(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('mobile');
        $sessionId = $this->seedSession($user);

        $response = $this->withHeader('Authorization', 'Bearer '.$token->plainTextToken)
            ->getJson('/api/user/sessions');

        $response->assertOk()
            ->assertJsonCount(1, 'devices')
            ->assertJsonPath('devices.0.is_current', true)
            ->assertJsonCount(1, 'browser_sessions')
            // Session ids are credentials — only the sha256 digest may leave
            // the server.
            ->assertJsonPath('browser_sessions.0.id', hash('sha256', $sessionId));
    }

    public function test_a_browser_session_can_be_revoked_by_digest(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('mobile');
        $sessionId = $this->seedSession($user);

        $this->withHeader('Authorization', 'Bearer '.$token->plainTextToken)
            ->deleteJson('/api/user/sessions/browser/'.hash('sha256', $sessionId))
            ->assertOk();

        $this->assertDatabaseMissing('sessions', ['id' => $sessionId]);
    }

    public function test_a_device_token_can_be_revoked_by_id(): void
    {
        $user = User::factory()->create();
        $current = $user->createToken('mobile');
        $other = $user->createToken('mobile');

        $this->withHeader('Authorization', 'Bearer '.$current->plainTextToken)
            ->deleteJson('/api/user/sessions/tokens/'.$other->accessToken->id)
            ->assertOk();

        $this->assertFalse($user->tokens()->pluck('id')->contains($other->accessToken->id));
    }

    public function test_logout_others_requires_password_and_keeps_the_current_token(): void
    {
        $user = User::factory()->create(['remember_token' => 'original-remember-token']);
        $current = $user->createToken('mobile');
        $other = $user->createToken('mobile');
        $this->seedSession($user);

        $this->withHeader('Authorization', 'Bearer '.$current->plainTextToken)
            ->postJson('/api/user/sessions/logout-others', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('current_password');

        $this->withHeader('Authorization', 'Bearer '.$current->plainTextToken)
            ->postJson('/api/user/sessions/logout-others', ['current_password' => 'password'])
            ->assertOk();

        $remaining = $user->tokens()->pluck('id');
        $this->assertTrue($remaining->contains($current->accessToken->id));
        $this->assertFalse($remaining->contains($other->accessToken->id));
        $this->assertDatabaseMissing('sessions', ['user_id' => $user->id]);
        // Rotating remember_token evicts browsers holding remember_web_* cookies.
        $this->assertNotSame('original-remember-token', $user->fresh()->remember_token);
    }

    public function test_revoking_a_browser_session_rotates_remember_token(): void
    {
        $user = User::factory()->create(['remember_token' => 'original-remember-token']);
        $token = $user->createToken('mobile');
        $sessionId = $this->seedSession($user);

        $this->withHeader('Authorization', 'Bearer '.$token->plainTextToken)
            ->deleteJson('/api/user/sessions/browser/'.hash('sha256', $sessionId))
            ->assertOk();

        $this->assertNotSame('original-remember-token', $user->fresh()->remember_token);
    }

    public function test_revoking_a_non_numeric_token_id_returns_404(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->deleteJson('/api/user/sessions/tokens/not-a-number')
            ->assertNotFound();
    }

    // ── Account deletion ────────────────────────────────────────────────

    public function test_deletion_requires_the_current_password(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->deleteJson('/api/user', ['current_password' => 'wrong-password'])
            ->assertStatus(422);

        $this->assertNotNull(User::find($user->id));
    }

    public function test_deletion_removes_the_user_and_all_credentials(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('mobile');
        $this->seedSession($user);
        DB::table('password_reset_tokens')->insert([
            'email' => $user->email,
            'token' => 'hashed-reset-token',
            'created_at' => now(),
        ]);

        $this->withHeader('Authorization', 'Bearer '.$token->plainTextToken)
            ->deleteJson('/api/user', ['current_password' => 'password'])
            ->assertOk();

        $this->assertNull(User::find($user->id));
        // No FK cascades exist (bare columns) — the controller must clean up.
        $this->assertDatabaseMissing('personal_access_tokens', ['tokenable_id' => $user->id]);
        $this->assertDatabaseMissing('sessions', ['user_id' => $user->id]);
        $this->assertDatabaseMissing('password_reset_tokens', ['email' => $user->email]);
    }
}
