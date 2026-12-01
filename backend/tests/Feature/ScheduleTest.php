<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class ScheduleTest extends TestCase
{
    use RefreshDatabase;

    public function test_all_housekeeping_commands_are_scheduled(): void
    {
        $scheduled = collect(app(Schedule::class)->events())
            ->map(fn ($event) => (string) $event->command);

        // Each of these tables only grows without its sweep; losing one
        // from the schedule is silent until the table is huge.
        foreach ([
            'sanctum:prune-expired',
            'auth:clear-resets',
            'queue:prune-failed',
            'queue:prune-batches',
            'sessions:prune',
        ] as $command) {
            $this->assertTrue(
                $scheduled->contains(fn ($line) => str_contains($line, $command)),
                "{$command} is not on the schedule."
            );
        }
    }

    public function test_sessions_prune_deletes_only_stale_rows(): void
    {
        $user = User::factory()->create();

        $stale = $this->seedSession($user->id, now()->subMinutes((int) config('session.lifetime') + 5)->getTimestamp());
        $fresh = $this->seedSession($user->id, now()->getTimestamp());

        $this->artisan('sessions:prune')->assertSuccessful();

        $this->assertDatabaseMissing('sessions', ['id' => $stale]);
        $this->assertDatabaseHas('sessions', ['id' => $fresh]);
    }

    private function seedSession(int $userId, int $lastActivity): string
    {
        $id = Str::random(40);

        DB::table('sessions')->insert([
            'id' => $id,
            'user_id' => $userId,
            'ip_address' => '127.0.0.1',
            'user_agent' => 'phpunit',
            'payload' => '',
            'last_activity' => $lastActivity,
        ]);

        return $id;
    }
}
