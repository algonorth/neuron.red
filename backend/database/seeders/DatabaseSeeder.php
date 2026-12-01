<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Dev convenience only — a known-credential verified account must
        // never exist in production, so the guard is not optional.
        if (app()->environment('local', 'testing')) {
            User::factory()->create([
                'name' => 'Test User',
                'handle' => 'test',
                'email' => 'test@example.com',
            ]);

            // 2FA fixture with a fixed secret (JBSWY3DPEHPK3PXP) so a dev
            // can enroll it in an authenticator app once and reuse it across
            // database resets.
            User::factory()->withTwoFactor('JBSWY3DPEHPK3PXP')->create([
                'name' => 'Two-Factor User',
                'handle' => 'test-2fa',
                'email' => 'test-2fa@example.com',
            ]);
        }
    }
}
