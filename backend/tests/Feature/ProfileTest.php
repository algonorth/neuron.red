<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProfileTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_view_profiles(): void
    {
        User::factory()->create(['handle' => 'howard']);

        $this->getJson('/api/profiles/howard')->assertStatus(401);
    }

    public function test_a_profile_exposes_only_public_fields(): void
    {
        $owner = User::factory()->create([
            'name' => 'Howard Kim',
            'handle' => 'howard',
            'email' => 'owner@example.com',
        ]);
        Sanctum::actingAs(User::factory()->create());

        $response = $this->getJson('/api/profiles/howard');

        $response->assertOk()
            ->assertJsonPath('profile.handle', 'howard')
            ->assertJsonPath('profile.name', 'Howard Kim')
            ->assertJsonStructure(['profile' => ['handle', 'name', 'joined_at']]);
        $this->assertStringNotContainsString('owner@example.com', $response->getContent());
    }

    public function test_profile_lookup_is_case_insensitive(): void
    {
        User::factory()->create(['handle' => 'howard']);
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/profiles/Howard')->assertOk()
            ->assertJsonPath('profile.handle', 'howard');
    }

    public function test_unknown_handles_return_404(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/profiles/nobody')->assertStatus(404);
    }

    public function test_users_can_change_their_handle(): void
    {
        $user = User::factory()->create(['handle' => 'oldname']);
        Sanctum::actingAs($user);

        $response = $this->putJson('/api/user/profile-information', [
            'name' => $user->name,
            'handle' => 'NewName',
            'email' => $user->email,
        ]);

        $response->assertOk()->assertJsonPath('user.handle', 'newname');
        $this->assertSame('newname', $user->fresh()->handle);
    }

    public function test_users_can_keep_their_own_handle_on_update(): void
    {
        $user = User::factory()->create(['handle' => 'keeper']);
        Sanctum::actingAs($user);

        $this->putJson('/api/user/profile-information', [
            'name' => $user->name,
            'handle' => 'keeper',
            'email' => $user->email,
        ])->assertOk()->assertJsonPath('user.handle', 'keeper');
    }

    public function test_users_cannot_take_anothers_handle(): void
    {
        User::factory()->create(['handle' => 'taken']);
        $user = User::factory()->create(['handle' => 'mine']);
        Sanctum::actingAs($user);

        $this->putJson('/api/user/profile-information', [
            'name' => $user->name,
            'handle' => 'taken',
            'email' => $user->email,
        ])->assertStatus(422)->assertJsonValidationErrors('handle');
    }
}
