<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class UserEndpointTest extends TestCase
{
    use RefreshDatabase;

    /**
     * The exact serialization contract of /api/user: every key the
     * frontend may rely on, and nothing else — a new secret column that
     * forgets $hidden should fail here, loudly.
     */
    private const EXPECTED_KEYS = [
        'id',
        'name',
        'handle',
        'email',
        'email_verified_at',
        'two_factor_confirmed_at',
        'avatar_url',
        'created_at',
        'updated_at',
    ];

    public function test_the_user_payload_is_pinned_for_web_clients(): void
    {
        // fresh(): actingAs serializes the given instance, and the factory
        // one never loaded the nullable 2FA columns from the table.
        $user = User::factory()->create()->fresh();

        $response = $this->asSpa()->actingAs($user)->getJson('/api/user')->assertOk();

        $this->assertEqualsCanonicalizing(self::EXPECTED_KEYS, array_keys($response->json()));
    }

    public function test_the_user_payload_is_pinned_for_bearer_clients(): void
    {
        $user = User::factory()->withTwoFactor()->create();
        $token = $user->createToken('mobile');

        $response = $this->withHeader('Authorization', 'Bearer '.$token->plainTextToken)
            ->getJson('/api/user')
            ->assertOk();

        // Same key set even with 2FA enabled — the secret and recovery
        // codes stay hidden on every transport.
        $this->assertEqualsCanonicalizing(self::EXPECTED_KEYS, array_keys($response->json()));
    }
}
