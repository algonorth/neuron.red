<?php

namespace App\Actions\Auth;

use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

class CreateNewUser
{
    /**
     * Validate the given input and create a new user, firing the Registered event.
     */
    public function create(array $input): User
    {
        // Handles and emails are stored lowercase; lowering before validation
        // makes unique checks case-insensitive on PostgreSQL.
        if (is_string($input['handle'] ?? null)) {
            $input['handle'] = Str::lower($input['handle']);
        }

        if (is_string($input['email'] ?? null)) {
            $input['email'] = Str::lower($input['email']);
        }

        $validated = validator($input, [
            'name' => ['required', 'string', 'max:255'],
            'handle' => [...User::handleRules(), 'unique:users,handle'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::defaults()],
        ])->validate();

        $user = User::create([
            'name' => $validated['name'],
            'handle' => $validated['handle'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
        ]);

        event(new Registered($user));

        return $user;
    }
}
