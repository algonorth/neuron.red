<?php

namespace App\Actions\Auth;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

class PruneExpiredTokens
{
    /**
     * Delete the user's expired API tokens. Called on every successful
     * login so a mobile user who re-authenticates after their token
     * lapses does not leave a dead row behind on the sessions page.
     * Covers both expiry mechanisms Sanctum knows: a per-token
     * expires_at, and the global sanctum.expiration age limit.
     */
    public function prune(User $user): void
    {
        $minutes = config('sanctum.expiration');

        $user->tokens()
            ->where(function (Builder $query) use ($minutes) {
                $query->where(function (Builder $query) {
                    $query->whereNotNull('expires_at')->where('expires_at', '<', now());
                });

                if ($minutes) {
                    $query->orWhere('created_at', '<', now()->subMinutes((int) $minutes));
                }
            })
            ->delete();
    }
}
