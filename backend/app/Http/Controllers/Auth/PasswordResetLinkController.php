<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;

class PasswordResetLinkController extends Controller
{
    public function store(Request $request)
    {
        if (is_string($request->input('email'))) {
            $request->merge(['email' => Str::lower($request->input('email'))]);
        }

        $request->validate(['email' => 'required|email']);

        // Always claim success. A distinct "no such user" reply would let
        // anyone probe which emails have accounts here (user enumeration),
        // which matters on a public platform. The broker's own 60-second
        // resend throttle is also hidden behind the same message.
        Password::sendResetLink($request->only('email'));

        return response()->json(['message' => __(Password::RESET_LINK_SENT)]);
    }
}
