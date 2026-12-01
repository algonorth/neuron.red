<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('handle', 20)->nullable()->after('name');
        });

        // Backfill existing rows: slugged name, uniquified with a numeric
        // suffix. Handles are stored lowercase; uniqueness below is therefore
        // effectively case-insensitive.
        $taken = [];
        foreach (DB::table('users')->select('id', 'name')->orderBy('id')->get() as $user) {
            $base = substr(Str::slug($user->name), 0, 20);
            if (strlen($base) < 3) {
                $base = 'user'.$user->id;
            }
            $handle = $base;
            for ($i = 2; isset($taken[$handle]); $i++) {
                $handle = substr($base, 0, 20 - strlen((string) $i)).$i;
            }
            $taken[$handle] = true;
            DB::table('users')->where('id', $user->id)->update(['handle' => $handle]);
        }

        Schema::table('users', function (Blueprint $table) {
            $table->string('handle', 20)->nullable(false)->change();
            $table->unique('handle');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['handle']);
            $table->dropColumn('handle');
        });
    }
};
