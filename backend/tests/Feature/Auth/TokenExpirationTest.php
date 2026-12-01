<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TokenExpirationTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_token_older_than_the_configured_expiration_is_rejected(): void
    {
        config(['sanctum.expiration' => 60]);

        $user = User::factory()->create();
        $token = $user->createToken('mobile')->plainTextToken;

        $this->travel(61)->minutes();

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/user')
            ->assertStatus(401);
    }

    public function test_a_fresh_token_works_while_expiration_is_configured(): void
    {
        config(['sanctum.expiration' => 60]);

        $user = User::factory()->create();
        $token = $user->createToken('mobile')->plainTextToken;

        $this->travel(59)->minutes();

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('email', $user->email);
    }

    public function test_login_prunes_the_users_expired_tokens(): void
    {
        config(['sanctum.expiration' => 60]);

        $user = User::factory()->create();

        // One token past the global age limit, one with a lapsed per-token
        // expires_at, one still alive.
        $user->createToken('stale-by-age');
        $user->tokens()->where('name', 'stale-by-age')->update(['created_at' => now()->subMinutes(120)]);
        $user->createToken('stale-by-expires-at', ['*'], now()->subMinute());
        $user->createToken('alive');

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertOk();

        // The two dead tokens are swept; 'alive' plus the freshly minted
        // 'mobile' token remain.
        $this->assertSame(
            ['alive', 'mobile'],
            $user->tokens()->orderBy('name')->pluck('name')->all()
        );
    }

    public function test_completing_a_two_factor_challenge_prunes_expired_tokens(): void
    {
        config(['sanctum.expiration' => 60]);

        $user = User::factory()->create([
            'two_factor_secret' => encrypt('secret'),
            'two_factor_recovery_codes' => encrypt(json_encode(['valid-recovery-code'])),
            'two_factor_confirmed_at' => now(),
        ]);
        $user->createToken('stale-by-age');
        $user->tokens()->where('name', 'stale-by-age')->update(['created_at' => now()->subMinutes(120)]);

        $challenge = $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->json('challenge');

        $this->postJson('/api/two-factor-challenge', [
            'recovery_code' => 'valid-recovery-code',
            'challenge' => $challenge,
        ])->assertOk();

        $this->assertSame(
            ['mobile'],
            $user->tokens()->pluck('name')->all()
        );
    }

    public function test_no_pruning_happens_when_expiration_is_unset(): void
    {
        // Explicit, not the env default: the dev .env ships with
        // SANCTUM_TOKEN_EXPIRATION set, and this test pins the unset case.
        config(['sanctum.expiration' => null]);

        $user = User::factory()->create();

        $user->createToken('old-but-valid');
        $user->tokens()->where('name', 'old-but-valid')->update(['created_at' => now()->subYear()]);

        $this->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertOk();

        // With no global expiration and no expires_at, age alone never
        // invalidates a token, so nothing may be deleted.
        $this->assertSame(
            ['mobile', 'old-but-valid'],
            $user->tokens()->orderBy('name')->pluck('name')->all()
        );
    }
}
