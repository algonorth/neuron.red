<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Support\Str;

class ProfileController extends Controller
{
    /**
     * Public-facing profile for a handle (looked up without the leading @).
     * Returns an explicit field subset — never the User model itself, which
     * would leak the account email to other logged-in users.
     */
    public function show(string $handle)
    {
        $user = User::where('handle', Str::lower($handle))->firstOrFail();

        return response()->json([
            'profile' => [
                'handle' => $user->handle,
                'name' => $user->name,
                'avatar_url' => $user->avatar_url,
                'joined_at' => $user->created_at,
            ],
        ]);
    }
}
