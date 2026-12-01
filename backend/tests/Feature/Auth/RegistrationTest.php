<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use App\Notifications\QueuedVerifyEmail;
use Illuminate\Auth\Events\Registered;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // Avoid the HIBP network call inside uncompromised() — see
        // PasswordResetTest for the same override.
        PasswordRule::defaults(fn () => PasswordRule::min(8));
    }

    private function payload(): array
    {
        return [
            'name' => 'New User',
            'handle' => 'newuser',
            'email' => 'new@example.com',
            'password' => 'brand-new-secret-9',
            'password_confirmation' => 'brand-new-secret-9',
        ];
    }

    public function test_web_registration_creates_a_session_and_no_token(): void
    {
        $response = $this->asSpa()->postJson('/api/register', $this->payload());

        $response->assertCreated()
            ->assertJsonPath('user.email', 'new@example.com')
            ->assertJsonMissingPath('token');

        $user = User::where('email', 'new@example.com')->sole();
        $this->assertAuthenticatedAs($user, 'web');
        $this->assertSame(0, $user->tokens()->count());
    }

    public function test_mobile_registration_issues_a_working_bearer_token(): void
    {
        $response = $this->postJson('/api/register', $this->payload());

        $response->assertCreated()->assertJsonStructure(['token', 'user']);

        $this->withHeader('Authorization', 'Bearer '.$response->json('token'))
            ->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('email', 'new@example.com');
    }

    public function test_registration_fires_the_registered_event(): void
    {
        Event::fake([Registered::class]);

        $this->postJson('/api/register', $this->payload())->assertCreated();

        Event::assertDispatched(Registered::class);
    }

    public function test_registration_sends_a_queued_verification_mail(): void
    {
        // Notification-side twin of the event test above — kept separate
        // because Event::fake would suppress the listener that sends this.
        Notification::fake();

        $this->postJson('/api/register', $this->payload())->assertCreated();

        $user = User::where('email', 'new@example.com')->sole();
        Notification::assertSentTo($user, QueuedVerifyEmail::class);
    }

    public function test_registration_and_login_treat_emails_case_insensitively(): void
    {
        $payload = $this->payload();
        $payload['email'] = 'Alice@Example.COM';

        $this->postJson('/api/register', $payload)
            ->assertCreated()
            ->assertJsonPath('user.email', 'alice@example.com');

        // A different-case twin must fail uniqueness on PostgreSQL.
        $duplicate = $this->payload();
        $duplicate['handle'] = 'otherhandle';
        $duplicate['email'] = 'ALICE@example.com';

        $this->postJson('/api/register', $duplicate)
            ->assertStatus(422)
            ->assertJsonValidationErrors('email');

        // Logging in with mixed casing still matches the stored lowercase email.
        $this->postJson('/api/login', [
            'email' => 'aLiCe@EXAMPLE.com',
            'password' => $payload['password'],
        ])->assertOk()->assertJsonPath('user.email', 'alice@example.com');
    }
}
