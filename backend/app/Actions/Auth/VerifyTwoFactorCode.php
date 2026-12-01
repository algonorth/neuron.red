<?php

namespace App\Actions\Auth;

use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Laravel\Fortify\Contracts\TwoFactorAuthenticationProvider;
use Laravel\Fortify\Fortify;

class VerifyTwoFactorCode
{
    public function __construct(private TwoFactorAuthenticationProvider $provider) {}

    /**
     * Verify a TOTP code or, failing that, a one-time recovery code.
     * Matched TOTP codes are recorded briefly to prevent replay within their
     * validity window; matched recovery codes are consumed atomically inside
     * a row-locked transaction so concurrent requests cannot reuse one.
     */
    public function verify(User $user, ?string $code, ?string $recoveryCode): bool
    {
        if (blank($user->two_factor_secret) || blank($user->two_factor_confirmed_at)) {
            return false;
        }

        if (filled($code)) {
            $normalized = trim($code);
            $valid = $this->provider->verify(
                Fortify::currentEncrypter()->decrypt($user->two_factor_secret),
                $normalized
            );

            if (! $valid) {
                return false;
            }

            // Cache::add() is atomic — reject replay of the same TOTP code
            // within the ±1 time-step acceptance window (~90 seconds).
            $replayKey = "totp_used:{$user->id}:".hash('sha256', $normalized);

            return Cache::add($replayKey, true, now()->addSeconds(90));
        }

        if (filled($recoveryCode)) {
            return DB::transaction(function () use ($user, $recoveryCode): bool {
                $locked = User::whereKey($user->getKey())->lockForUpdate()->first();

                if (! $locked || blank($locked->two_factor_recovery_codes)) {
                    return false;
                }

                // hash_equals rather than in_array: recovery codes are
                // credentials, so the comparison must be timing-safe (this
                // matches Fortify's own challenge implementation).
                $match = collect($locked->recoveryCodes() ?? [])->first(
                    fn (string $candidate) => hash_equals($candidate, $recoveryCode)
                );

                if ($match !== null) {
                    $locked->replaceRecoveryCode($match);

                    return true;
                }

                return false;
            });
        }

        return false;
    }
}
