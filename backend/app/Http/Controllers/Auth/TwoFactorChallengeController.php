<?php

namespace App\Http\Controllers\Auth;

use App\Actions\Auth\PruneExpiredTokens;
use App\Actions\Auth\VerifyTwoFactorCode;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\ValidationException;

class TwoFactorChallengeController extends Controller
{
    /**
     * Cookie clients stash the pending user id in the session (set by
     * AuthenticatedSessionController::store); mobile clients get it back
     * via a short-lived cache-backed "challenge" token instead, since they
     * have no session to stash it in.
     */
    public function store(Request $request, VerifyTwoFactorCode $verifier, PruneExpiredTokens $pruner)
    {
        $request->validate([
            'code' => 'nullable|string',
            'recovery_code' => 'nullable|string',
            'challenge' => $request->hasSession() ? 'nullable|string' : 'required|string',
        ]);

        if ($request->hasSession()) {
            $expiresAt = $request->session()->get('login.expires_at');

            if ($expiresAt !== null && now()->getTimestamp() > (int) $expiresAt) {
                $request->session()->forget(['login.id', 'login.remember', 'login.expires_at']);

                throw ValidationException::withMessages([
                    'code' => 'This challenge has expired. Please log in again.',
                ]);
            }

            $userId = $request->session()->get('login.id');
            $user = $userId ? User::find($userId) : null;

            if (! $user) {
                throw ValidationException::withMessages([
                    'code' => 'This challenge has expired. Please log in again.',
                ]);
            }

            if (! $verifier->verify($user, $request->input('code'), $request->input('recovery_code'))) {
                throw ValidationException::withMessages([
                    'code' => 'The provided code was invalid.',
                ]);
            }

            // Same sweep as the password login path: a completed challenge is a
            // successful login, so expired tokens go now.
            $pruner->prune($user);

            $request->session()->forget(['login.id', 'login.expires_at']);
            // Honor the 'remember' choice stashed by the login step.
            Auth::login($user, (bool) $request->session()->pull('login.remember', false));
            $request->session()->regenerate();

            return response()->json(['user' => $user]);
        }

        $challenge = (string) $request->input('challenge');
        $challengeKey = "two_factor_challenge:{$challenge}";

        // Lock around check-verify-consume so concurrent requests with the same
        // challenge token cannot mint multiple bearer tokens.
        $user = Cache::lock("two_factor_challenge_lock:{$challenge}", 5)->block(5, function () use ($challengeKey, $request, $verifier) {
            $userId = Cache::get($challengeKey);
            $user = $userId ? User::find($userId) : null;

            if (! $user) {
                throw ValidationException::withMessages([
                    'code' => 'This challenge has expired. Please log in again.',
                ]);
            }

            if (! $verifier->verify($user, $request->input('code'), $request->input('recovery_code'))) {
                throw ValidationException::withMessages([
                    'code' => 'The provided code was invalid.',
                ]);
            }

            Cache::forget($challengeKey);

            return $user;
        });

        $pruner->prune($user);

        $token = $user->createToken('mobile')->plainTextToken;

        return response()->json(['token' => $token, 'user' => $user]);
    }
}
