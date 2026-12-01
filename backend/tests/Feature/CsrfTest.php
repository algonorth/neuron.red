<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CsrfTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // VerifyCsrfToken short-circuits under the 'testing' environment,
        // so this suite masquerades as 'local' to exercise the real check.
        $this->app['env'] = 'local';
    }

    public function test_stateful_posts_without_a_csrf_token_are_rejected(): void
    {
        $user = User::factory()->create();

        // Request from the SPA's origin = stateful = CSRF-protected. No
        // X-XSRF-TOKEN header → 419, even with valid credentials.
        $this->asSpa()->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertStatus(419);
    }

    public function test_bearer_token_clients_are_exempt_from_csrf(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('mobile');

        // No cookies, no ambient credentials — nothing to forge, so the
        // sessionless transport bypasses CSRF entirely.
        $this->withHeader('Authorization', 'Bearer '.$token->plainTextToken)
            ->postJson('/api/logout')
            ->assertOk();
    }
}
