<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Laravel\Fortify\Actions\GenerateNewRecoveryCodes;

class RecoveryCodeController extends Controller
{
    public function view(Request $request)
    {
        $request->validate(['current_password' => ['required', 'current_password:sanctum']]);

        return response()->json(['recovery_codes' => $this->requireTwoFactorEnabled($request)->recoveryCodes()]);
    }

    public function regenerate(Request $request, GenerateNewRecoveryCodes $generate)
    {
        $request->validate(['current_password' => ['required', 'current_password:sanctum']]);

        $user = $this->requireTwoFactorEnabled($request);
        $generate($user);

        // Same envelope as TwoFactorAuthenticationController::confirm, so
        // the frontend reads one shape wherever codes appear.
        return response()->json(['recovery_codes' => $user->fresh()->recoveryCodes()]);
    }

    /**
     * two_factor_recovery_codes is null until 2FA is confirmed; calling
     * recoveryCodes()/GenerateNewRecoveryCodes on that user decrypts null
     * and throws a 500 instead of a clean 4xx, so guard it explicitly here.
     */
    private function requireTwoFactorEnabled(Request $request): User
    {
        $user = $request->user();

        abort_if(! $user->two_factor_confirmed_at, 422, 'Two-factor authentication is not enabled.');

        return $user;
    }
}
