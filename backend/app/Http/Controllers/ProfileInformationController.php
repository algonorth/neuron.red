<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ProfileInformationController extends Controller
{
    public function update(Request $request)
    {
        $user = $request->user();

        // Stored lowercase — see User::handleRules() and case-insensitive email uniqueness.
        if (is_string($request->input('handle'))) {
            $request->merge(['handle' => Str::lower($request->input('handle'))]);
        }

        if (is_string($request->input('email'))) {
            $request->merge(['email' => Str::lower($request->input('email'))]);
        }

        $emailChanging = $request->input('email') !== Str::lower($user->email);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'handle' => [...User::handleRules(), Rule::unique('users', 'handle')->ignore($user->id)],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users')->ignore($user->id)],
            // Changing the login email hands the account to whoever controls
            // the new address (verify it, then password-reset against it), so
            // it re-checks the password like the other sensitive actions in
            // routes/api.php. Name/handle edits stay password-free.
            'current_password' => $emailChanging
                ? ['required', 'current_password:sanctum']
                : ['nullable'],
        ]);

        if ($validated['email'] !== Str::lower($user->email)) {
            $user->forceFill([
                'email' => $validated['email'],
                'email_verified_at' => null,
            ])->save();
            $user->sendEmailVerificationNotification();
        }

        $user->forceFill([
            'name' => $validated['name'],
            'handle' => $validated['handle'],
        ])->save();

        return response()->json(['user' => $user->fresh()]);
    }
}
