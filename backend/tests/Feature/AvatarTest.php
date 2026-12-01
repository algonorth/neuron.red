<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AvatarTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('public');
    }

    public function test_web_clients_can_upload_an_avatar(): void
    {
        $user = User::factory()->create();

        $response = $this->asSpa()->actingAs($user)->postJson('/api/user/avatar', [
            'avatar' => UploadedFile::fake()->image('me.jpg', 512, 512),
        ]);

        $response->assertOk()->assertJsonPath('user.id', $user->id);
        $this->assertNotNull($response->json('user.avatar_url'));

        Storage::disk('public')->assertExists($user->fresh()->avatar_path);
    }

    public function test_mobile_clients_can_upload_an_avatar(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('mobile');

        $this->withHeader('Authorization', 'Bearer '.$token->plainTextToken)
            ->postJson('/api/user/avatar', [
                'avatar' => UploadedFile::fake()->image('me.png', 512, 512),
            ])->assertOk();

        Storage::disk('public')->assertExists($user->fresh()->avatar_path);
    }

    public function test_replacing_an_avatar_deletes_the_old_file(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/user/avatar', [
            'avatar' => UploadedFile::fake()->image('first.jpg'),
        ])->assertOk();
        $old = $user->fresh()->avatar_path;

        $this->postJson('/api/user/avatar', [
            'avatar' => UploadedFile::fake()->image('second.jpg'),
        ])->assertOk();

        // Replaced, not accumulated — orphaned files would grow forever.
        Storage::disk('public')->assertMissing($old);
        Storage::disk('public')->assertExists($user->fresh()->avatar_path);
    }

    public function test_removing_the_avatar_is_idempotent(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/user/avatar', [
            'avatar' => UploadedFile::fake()->image('me.jpg'),
        ])->assertOk();
        $path = $user->fresh()->avatar_path;

        $this->deleteJson('/api/user/avatar')
            ->assertOk()
            ->assertJsonPath('user.avatar_url', null);

        Storage::disk('public')->assertMissing($path);
        $this->assertNull($user->fresh()->avatar_path);

        // A second remove (double click, retry) succeeds quietly.
        $this->deleteJson('/api/user/avatar')->assertOk();
    }

    public function test_non_image_uploads_are_rejected(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/user/avatar', [
            'avatar' => UploadedFile::fake()->create('resume.pdf', 100, 'application/pdf'),
        ])->assertStatus(422)->assertJsonValidationErrors('avatar');
    }

    public function test_oversized_uploads_are_rejected(): void
    {
        Sanctum::actingAs(User::factory()->create());

        // The frontend downscales before uploading; 5MB is the backstop.
        $this->postJson('/api/user/avatar', [
            'avatar' => UploadedFile::fake()->image('huge.jpg')->size(6 * 1024),
        ])->assertStatus(422)->assertJsonValidationErrors('avatar');
    }

    public function test_deleting_the_account_deletes_the_avatar_file(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/user/avatar', [
            'avatar' => UploadedFile::fake()->image('me.jpg'),
        ])->assertOk();
        $path = $user->fresh()->avatar_path;

        $this->deleteJson('/api/user', ['current_password' => 'password'])->assertOk();

        Storage::disk('public')->assertMissing($path);
    }

    public function test_public_profiles_expose_the_avatar_url(): void
    {
        $owner = User::factory()->create(['handle' => 'pictured']);
        Sanctum::actingAs($owner);
        $this->postJson('/api/user/avatar', [
            'avatar' => UploadedFile::fake()->image('me.jpg'),
        ])->assertOk();

        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/profiles/pictured')
            ->assertOk()
            ->assertJsonPath('profile.avatar_url', $owner->fresh()->avatar_url);
        $this->assertNotNull($owner->fresh()->avatar_url);
    }

    public function test_avatar_path_never_serializes(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/user/avatar', [
            'avatar' => UploadedFile::fake()->image('me.jpg'),
        ])->assertOk()->assertJsonMissingPath('user.avatar_path');

        // Clients get avatar_url only; the storage path is internal.
        $this->getJson('/api/user')
            ->assertOk()
            ->assertJsonMissingPath('avatar_path');
    }

    public function test_avatars_are_reencoded_as_bounded_square_jpegs(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->postJson('/api/user/avatar', [
            'avatar' => UploadedFile::fake()->image('wide.png', 800, 600),
        ])->assertOk();

        $path = $user->fresh()->avatar_path;
        $this->assertStringEndsWith('.jpg', $path);

        $bytes = Storage::disk('public')->get($path);
        $info = getimagesizefromstring($bytes);
        $this->assertSame(512, $info[0]);
        $this->assertSame(512, $info[1]);
        $this->assertSame(IMAGETYPE_JPEG, $info[2]);
    }
}
