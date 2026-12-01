<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HandleRegistrationTest extends TestCase
{
    use RefreshDatabase;

    private function payload(array $overrides = []): array
    {
        return array_merge([
            'name' => 'New User',
            'handle' => 'newuser',
            'email' => 'new@example.com',
            'password' => 'maple-Sonar!3-driftCove',
            'password_confirmation' => 'maple-Sonar!3-driftCove',
        ], $overrides);
    }

    public function test_registration_requires_a_handle(): void
    {
        $response = $this->postJson('/api/register', $this->payload(['handle' => null]));

        $response->assertStatus(422)->assertJsonValidationErrors('handle');
    }

    public function test_registration_stores_the_handle_lowercased(): void
    {
        $response = $this->postJson('/api/register', $this->payload(['handle' => 'NewUser']));

        $response->assertStatus(201)->assertJsonPath('user.handle', 'newuser');
        $this->assertDatabaseHas('users', ['email' => 'new@example.com', 'handle' => 'newuser']);
    }

    public function test_registration_rejects_a_taken_handle_case_insensitively(): void
    {
        User::factory()->create(['handle' => 'taken']);

        $response = $this->postJson('/api/register', $this->payload(['handle' => 'Taken']));

        $response->assertStatus(422)->assertJsonValidationErrors('handle');
    }

    public function test_registration_rejects_malformed_handles(): void
    {
        foreach (['ab', 'has space', '-leading', 'way-too-long-for-a-handle', 'bad!chars'] as $bad) {
            $this->postJson('/api/register', $this->payload(['handle' => $bad]))
                ->assertStatus(422)
                ->assertJsonValidationErrors('handle');
        }
    }
}
