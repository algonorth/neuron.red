<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Laravel\Sanctum\PersonalAccessToken;

class UserSessionController extends Controller
{
    /**
     * "Devices" = real personal_access_tokens rows (mobile logins).
     * "Browser sessions" = rows in the sessions table (cookie logins).
     * A cookie request's own access token is Sanctum's in-memory
     * TransientToken (never persisted), so currentTokenId stays null for
     * cookie clients and every real token row is correctly "another device".
     */
    public function index(Request $request)
    {
        $user = $request->user();
        $currentTokenId = $this->currentTokenId($request);
        $currentSessionId = $request->hasSession() ? $request->session()->getId() : null;

        $devices = $user->tokens()->orderByDesc('last_used_at')->get()->map(fn ($token) => [
            'id' => $token->id,
            'name' => $token->name,
            'last_used_at' => $token->last_used_at,
            'created_at' => $token->created_at,
            'is_current' => $token->id === $currentTokenId,
        ])->values();

        // Session ids are credentials (they're what the encrypted session
        // cookie wraps), so only a digest ever leaves the server; revocation
        // matches on the same digest.
        $browserSessions = collect(DB::table('sessions')->where('user_id', $user->id)->orderByDesc('last_activity')->get())
            ->map(fn ($session) => [
                'id' => hash('sha256', $session->id),
                'ip_address' => $session->ip_address,
                'user_agent' => $session->user_agent,
                'last_active' => Carbon::createFromTimestamp($session->last_activity),
                'is_current' => $session->id === $currentSessionId,
            ])->values();

        return response()->json(['devices' => $devices, 'browser_sessions' => $browserSessions]);
    }

    public function destroyToken(Request $request, string $id)
    {
        $request->user()->tokens()->where('id', $id)->delete();

        return response()->json(['message' => 'Device signed out.']);
    }

    public function destroySession(Request $request, string $id)
    {
        // $id is the sha256 digest handed out by index() — resolve it back
        // to the real session id server-side.
        $sessionId = collect(DB::table('sessions')->where('user_id', $request->user()->id)->pluck('id'))
            ->first(fn (string $realId) => hash_equals(hash('sha256', $realId), $id));

        if ($sessionId !== null) {
            DB::table('sessions')->where('user_id', $request->user()->id)->where('id', $sessionId)->delete();

            // Deleting a sessions row alone does not evict a browser holding a
            // remember_web_* recaller cookie. Rotate remember_token so a
            // revoked remembered browser cannot silently re-authenticate; if
            // *this* browser was remembered, re-issue its recaller cookie.
            if (! $request->hasSession() || $sessionId !== $request->session()->getId()) {
                $this->rotateRememberToken($request);
            }
        }

        return response()->json(['message' => 'Session signed out.']);
    }

    public function logoutOthers(Request $request)
    {
        $request->validate(['current_password' => ['required', 'current_password:sanctum']]);

        $user = $request->user();
        $currentTokenId = $this->currentTokenId($request);

        $user->tokens()->when($currentTokenId, fn ($query) => $query->where('id', '!=', $currentTokenId))->delete();

        $sessions = DB::table('sessions')->where('user_id', $user->id);
        if ($request->hasSession()) {
            $sessions->where('id', '!=', $request->session()->getId());
        }
        $sessions->delete();

        $this->rotateRememberToken($request);

        return response()->json(['message' => 'Logged out of all other sessions and devices.']);
    }

    private function rotateRememberToken(Request $request): void
    {
        $user = $request->user();
        $wasRemembered = $request->hasSession()
            && $request->cookies->has(Auth::guard('web')->getRecallerName());

        $user->setRememberToken(Str::random(60));
        $user->save();

        if ($wasRemembered) {
            Auth::guard('web')->login($user, true);
        }
    }

    private function currentTokenId(Request $request): ?int
    {
        $token = $request->user()->currentAccessToken();

        return $token instanceof PersonalAccessToken ? $token->id : null;
    }
}
