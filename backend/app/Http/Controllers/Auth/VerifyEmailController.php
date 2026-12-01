<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\URL;

class VerifyEmailController extends Controller
{
    /**
     * Reached by a real browser navigating the link in the verification
     * email, not by the SPA's fetch layer — that's why this stays in
     * web.php instead of joining everything else under /api. Every outcome
     * redirects to the frontend's /email-verified page (styled, with error
     * states) rather than aborting into raw framework HTML.
     */
    public function __invoke(Request $request, $id, $hash)
    {
        $destination = config('app.frontend_url').'/email-verified';

        // Authentic-but-expired gets its own message: the user clicked a
        // real link too late and should just request a fresh one.
        if (URL::hasCorrectSignature($request) && ! URL::signatureHasNotExpired($request)) {
            return redirect($destination.'?error=expired');
        }

        if (! $request->hasValidSignature()) {
            return redirect($destination.'?error=invalid');
        }

        $user = User::find($id);

        if (! $user || ! hash_equals((string) $hash, sha1($user->getEmailForVerification()))) {
            return redirect($destination.'?error=invalid');
        }

        if (! $user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
            event(new Verified($user));
        }

        return redirect($destination);
    }
}
