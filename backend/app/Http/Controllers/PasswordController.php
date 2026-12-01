<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Laravel\Sanctum\PersonalAccessToken;

class PasswordController extends Controller
{
    public function update(Request $request)
    {
        $validated = $request->validate([
            'current_password' => ['required', 'current_password:sanctum'],
            'password' => ['required', 'confirmed', Password::defaults()],
        ]);

        $user = $request->user();
        $wasRemembered = $request->hasSession()
            && $request->cookies->has(Auth::guard('web')->getRecallerName());

        $user->forceFill([
            'password' => Hash::make($validated['password']),
            'remember_token' => Str::random(60),
        ])->save();

        // Mirror the reset flow (NewPasswordController): changing the
        // password implies the old one may be in an attacker's hands, so
        // revoke every other token and session — keeping only the one
        // making this request, which just proved current_password.
        $token = $user->currentAccessToken();
        $currentTokenId = $token instanceof PersonalAccessToken ? $token->id : null;
        $user->tokens()->when($currentTokenId, fn ($query) => $query->where('id', '!=', $currentTokenId))->delete();

        $sessions = DB::table('sessions')->where('user_id', $user->id);
        if ($request->hasSession()) {
            $sessions->where('id', '!=', $request->session()->getId());
        }
        $sessions->delete();

        if ($wasRemembered) {
            Auth::guard('web')->login($user, true);
        }

        return response()->json(['message' => 'Password updated.']);
    }
}
