<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Laravel\Fortify\Actions\ConfirmTwoFactorAuthentication;
use Laravel\Fortify\Actions\DisableTwoFactorAuthentication;
use Laravel\Fortify\Actions\EnableTwoFactorAuthentication;
use Laravel\Fortify\Fortify;

class TwoFactorAuthenticationController extends Controller
{
    /**
     * Enable/disable re-verify current_password inline on every call — no
     * session-based "confirm password" grace window, since that can't work
     * for bearer-token clients. confirm() doesn't need it: the TOTP code
     * itself is proof of possession, matching Fortify's own convention.
     */
    public function store(Request $request, EnableTwoFactorAuthentication $enable)
    {
        $request->validate(['current_password' => ['required', 'current_password:sanctum']]);

        $user = $request->user();
        abort_if($user->two_factor_confirmed_at, 422, 'Two-factor authentication is already enabled.');

        // Force a fresh secret if a previous unconfirmed enrollment was abandoned.
        $enable($user, true);

        $user = $user->fresh();

        // Alongside the QR SVG: the plaintext secret for manual entry (no
        // camera) and the otpauth:// URL for a mobile deep link. Installed
        // Fortify has no twoFactorSecretKey() helper — decrypt directly.
        return response()->json([
            'svg' => $user->twoFactorQrCodeSvg(),
            'secret' => Fortify::currentEncrypter()->decrypt($user->two_factor_secret),
            'url' => $user->twoFactorQrCodeUrl(),
        ]);
    }

    public function destroy(Request $request, DisableTwoFactorAuthentication $disable)
    {
        $request->validate(['current_password' => ['required', 'current_password:sanctum']]);

        $disable($request->user());

        return response()->json(['message' => 'Two-factor authentication disabled.']);
    }

    public function confirm(Request $request, ConfirmTwoFactorAuthentication $confirm)
    {
        $request->validate(['code' => 'required|string']);

        $user = $request->user();
        abort_if($user->two_factor_confirmed_at, 422, 'Two-factor authentication is already enabled.');

        // The action itself verifies the code against the provider and
        // throws a ValidationException on mismatch — no need to duplicate
        // that check here.
        $confirm($user, $request->code);

        return response()->json(['recovery_codes' => $user->fresh()->recoveryCodes()]);
    }
}
