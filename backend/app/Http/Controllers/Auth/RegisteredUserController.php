<?php

namespace App\Http\Controllers\Auth;

use App\Actions\Auth\CreateNewUser;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class RegisteredUserController extends Controller
{
    /**
     * Cookie clients (request already has a stateful session started by
     * Sanctum's EnsureFrontendRequestsAreStateful) get logged in via session;
     * everyone else gets an API token. Same endpoint, same validation, same
     * response shape modulo "token" vs nothing.
     */
    public function store(Request $request, CreateNewUser $creator)
    {
        $user = $creator->create($request->all());

        if ($request->hasSession()) {
            Auth::login($user);
            $request->session()->regenerate();

            return response()->json(['user' => $user], 201);
        }

        $token = $user->createToken('mobile')->plainTextToken;

        return response()->json(['token' => $token, 'user' => $user], 201);
    }
}
