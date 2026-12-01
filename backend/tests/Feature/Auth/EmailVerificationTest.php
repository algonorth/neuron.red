<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use App\Notifications\QueuedResetPassword;
use App\Notifications\QueuedVerifyEmail;
use Illuminate\Auth\Events\Verified;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class EmailVerificationTest extends TestCase
{
    use RefreshDatabase;

    private function verificationUrl(User $user, ?string $hash = null): string
    {
        return URL::temporarySignedRoute('verification.verify', now()->addMinutes(60), [
            'id' => $user->id,
            'hash' => $hash ?? sha1($user->email),
        ]);
    }

    public function test_a_signed_link_verifies_and_redirects_to_the_frontend(): void
    {
        Event::fake([Verified::class]);
        $user = User::factory()->unverified()->create();

        $this->get($this->verificationUrl($user))
            ->assertRedirect(config('app.frontend_url').'/email-verified');

        $this->assertNotNull($user->fresh()->email_verified_at);
        Event::assertDispatched(Verified::class);
    }

    public function test_a_tampered_hash_redirects_with_an_error(): void
    {
        $user = User::factory()->unverified()->create();

        // Validly signed URL, but for a hash that doesn't match the email.
        $this->get($this->verificationUrl($user, sha1('someone-else@example.com')))
            ->assertRedirect(config('app.frontend_url').'/email-verified?error=invalid');

        $this->assertNull($user->fresh()->email_verified_at);
    }

    public function test_an_unsigned_link_redirects_with_an_error(): void
    {
        $user = User::factory()->unverified()->create();

        $this->get(route('verification.verify', [
            'id' => $user->id,
            'hash' => sha1($user->email),
        ]))->assertRedirect(config('app.frontend_url').'/email-verified?error=invalid');

        $this->assertNull($user->fresh()->email_verified_at);
    }

    public function test_an_expired_link_redirects_with_its_own_error(): void
    {
        $user = User::factory()->unverified()->create();

        // Authentic signature, past its expiry — distinguished from a forged
        // link so the frontend can say "request a fresh one".
        $url = URL::temporarySignedRoute('verification.verify', now()->subMinute(), [
            'id' => $user->id,
            'hash' => sha1($user->email),
        ]);

        $this->get($url)
            ->assertRedirect(config('app.frontend_url').'/email-verified?error=expired');

        $this->assertNull($user->fresh()->email_verified_at);
    }

    public function test_verifying_twice_does_not_refire_the_event(): void
    {
        Event::fake([Verified::class]);
        $user = User::factory()->create(); // already verified

        $this->get($this->verificationUrl($user))
            ->assertRedirect(config('app.frontend_url').'/email-verified');

        Event::assertNotDispatched(Verified::class);
    }

    public function test_an_unverified_user_can_request_a_new_link(): void
    {
        Notification::fake();
        $user = User::factory()->unverified()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/email/verification-notification')->assertOk();

        Notification::assertSentTo($user, QueuedVerifyEmail::class);
    }

    public function test_resending_to_a_verified_user_sends_nothing(): void
    {
        Notification::fake();
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/email/verification-notification')->assertOk();

        Notification::assertNothingSent();
    }

    public function test_auth_mails_are_queued(): void
    {
        // Pins the ShouldQueue contract: losing it silently moves SMTP
        // latency back into the register/reset/resend request path.
        $this->assertInstanceOf(ShouldQueue::class, new QueuedVerifyEmail);
        $this->assertInstanceOf(ShouldQueue::class, new QueuedResetPassword('token'));
    }
}
