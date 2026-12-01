<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Normalize existing email addresses to lowercase and add a case-insensitive
     * unique index on PostgreSQL so Alice@example.com and alice@example.com can
     * never coexist as distinct accounts.
     */
    public function up(): void
    {
        DB::table('users')->update([
            'email' => DB::raw('LOWER(email)'),
        ]);

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('CREATE UNIQUE INDEX users_email_lower_unique ON users (LOWER(email))');
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('DROP INDEX IF EXISTS users_email_lower_unique');
        }
    }
};
