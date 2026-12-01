<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

/**
 * Pins the behavior of the 'verified' middleware group in routes/api.php
 * before any real content-creating route exists: unverified users get a
 * 403 on both transports, verified users pass. Registers a throwaway
 * route inside the same middleware stack the real group uses.
 */
class VerifiedMiddlewareTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Route::middleware(['api', 'auth:sanctum', 'verified'])
            ->post('/api/test-verified-only', fn () => response()->json(['ok' => true]));
    }

    public function test_unverified_users_are_rejected_on_the_web_transport(): void
    {
        $user = User::factory()->unverified()->create();

        $this->asSpa()->actingAs($user)
            ->postJson('/api/test-verified-only')
            ->assertStatus(403);
    }

    public function test_unverified_users_are_rejected_on_the_mobile_transport(): void
    {
        $user = User::factory()->unverified()->create();
        $token = $user->createToken('mobile')->plainTextToken;

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/test-verified-only')
            ->assertStatus(403);
    }

    public function test_verified_users_pass_on_the_web_transport(): void
    {
        $user = User::factory()->create();

        $this->asSpa()->actingAs($user)
            ->postJson('/api/test-verified-only')
            ->assertOk()
            ->assertJson(['ok' => true]);
    }

    public function test_verified_users_pass_on_the_mobile_transport(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('mobile')->plainTextToken;

        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/test-verified-only')
            ->assertOk()
            ->assertJson(['ok' => true]);
    }

    public function test_guests_are_still_401_not_403(): void
    {
        $this->postJson('/api/test-verified-only')->assertStatus(401);
    }
}
