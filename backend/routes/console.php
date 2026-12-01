<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schedule;
use Illuminate\Support\Facades\Schema;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// The framework only sweeps stale database sessions via a [2, 100] lottery
// on session writes — a low-traffic app can carry dead rows for months.
// The Schema guard keeps the command from exploding mid-migration.
Artisan::command('sessions:prune', function () {
    if (! Schema::hasTable('sessions')) {
        $this->warn('sessions table does not exist; nothing to prune.');

        return;
    }

    $deleted = DB::table('sessions')
        ->where('last_activity', '<', now()->subMinutes((int) config('session.lifetime'))->getTimestamp())
        ->delete();

    $this->info("Pruned {$deleted} expired sessions.");
})->purpose('Delete expired rows from the sessions table');

// Housekeeping for every credential/queue table that otherwise only grows.
// The prod scheduler container already runs schedule:work; dev doesn't
// need these (dev databases are disposable).
Schedule::command('sanctum:prune-expired --hours=24')->daily();
Schedule::command('auth:clear-resets')->daily();
Schedule::command('queue:prune-failed --hours=168')->daily();
Schedule::command('queue:prune-batches')->daily();
Schedule::command('sessions:prune')->daily();
