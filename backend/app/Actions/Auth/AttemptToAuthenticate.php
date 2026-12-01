<?php

namespace App\Actions\Auth;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AttemptToAuthenticate
{
    /**
     * Validate credentials WITHOUT logging the user in. The controller
     * decides what "logged in" means afterward (session vs token), and a
     * user with 2FA enabled must never be authenticated — even transiently
     * within one request — before completing their challenge. Fortify's own
     * flow validates-without-login for exactly this reason; attempt() would
     * fire Login events and cycle remember tokens for a half-authenticated
     * user.
     */
    public function attempt(Request $request): User
    {
        if (is_string($request->input('email'))) {
            $request->merge(['email' => Str::lower($request->input('email'))]);
        }

        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (! Auth::validate($credentials)) {
            throw ValidationException::withMessages([
                'email' => 'These credentials do not match our records.',
            ]);
        }

        return Auth::getProvider()->retrieveByCredentials($credentials);
    }
}
