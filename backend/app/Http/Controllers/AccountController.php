<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class AccountController extends Controller
{
    public function destroy(Request $request)
    {
        $request->validate(['current_password' => ['required', 'current_password:sanctum']]);

        $user = $request->user();

        // personal_access_tokens.tokenable_id and sessions.user_id are both
        // bare columns with no FK/cascade (confirmed by reading the
        // migrations), so orphaned rows must be cleaned up explicitly here.
        DB::transaction(function () use ($user) {
            $user->tokens()->delete();
            DB::table('sessions')->where('user_id', $user->id)->delete();
            DB::table('password_reset_tokens')->where('email', $user->email)->delete();
            $user->delete();
        });

        // Only after the transaction commits — if the delete rolled back,
        // the surviving account would otherwise point at a missing file.
        if ($user->avatar_path) {
            Storage::disk('public')->delete($user->avatar_path);
        }

        if ($request->hasSession()) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->json(['message' => 'Account deleted.']);
    }
}
