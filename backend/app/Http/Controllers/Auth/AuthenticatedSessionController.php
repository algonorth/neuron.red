<?php

namespace App\Http\Controllers\Auth;

use App\Actions\Auth\AttemptToAuthenticate;
use App\Actions\Auth\PruneExpiredTokens;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Laravel\Sanctum\PersonalAccessToken;

class AuthenticatedSessionController extends Controller
{
    public function store(Request $request, AttemptToAuthenticate $authenticator, PruneExpiredTokens $pruner)
    {
        // Credentials are validated without logging in — 2FA users must not
        // be authenticated, even within this request, until they pass the
        // challenge.
        $user = $authenticator->attempt($request);

        if ($user->two_factor_secret && $user->two_factor_confirmed_at) {
            if ($request->hasSession()) {
                $request->session()->put('login.id', $user->getKey());
                // Carried across the challenge so "remember me" survives 2FA.
                $request->session()->put('login.remember', $request->boolean('remember'));
                // Match the 5-minute TTL on mobile challenges so a pending
                // 2FA login never outlives a short verification window.
                $request->session()->put('login.expires_at', now()->addMinutes(5)->getTimestamp());

                return response()->json(['two_factor' => true]);
            }

            $challenge = Str::random(40);
            Cache::put("two_factor_challenge:{$challenge}", $user->id, now()->addMinutes(5));

            return response()->json(['two_factor' => true, 'challenge' => $challenge]);
        }

        // A successful login is the natural moment to sweep this user's
        // expired tokens, so lapsed mobile logins don't pile up as dead
        // rows on the sessions page.
        $pruner->prune($user);

        if ($request->hasSession()) {
            // Optional 'remember' flag issues a recaller cookie so the
            // session outlives the browser. Token clients don't need it —
            // their token already persists until it expires.
            Auth::login($user, $request->boolean('remember'));
            $request->session()->regenerate();

            return response()->json(['user' => $user]);
        }

        $token = $user->createToken('mobile')->plainTextToken;

        return response()->json(['token' => $token, 'user' => $user]);
    }

    public function destroy(Request $request)
    {
        $token = $request->user()->currentAccessToken();

        if ($token instanceof PersonalAccessToken) {
            $token->delete();
        }

        if ($request->hasSession()) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->json(['message' => 'Logged out']);
    }
}
