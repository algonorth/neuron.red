<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\Auth\EmailVerificationNotificationController;
use App\Http\Controllers\Auth\NewPasswordController;
use App\Http\Controllers\Auth\PasswordResetLinkController;
use App\Http\Controllers\Auth\RegisteredUserController;
use App\Http\Controllers\Auth\TwoFactorChallengeController;
use App\Http\Controllers\AvatarController;
use App\Http\Controllers\PasswordController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ProfileInformationController;
use App\Http\Controllers\RecoveryCodeController;
use App\Http\Controllers\TwoFactorAuthenticationController;
use App\Http\Controllers\UserSessionController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Single surface for both cookie (web) and bearer-token (mobile) clients.
// Sanctum's statefulApi() middleware makes auth:sanctum below transparently
// support both; each controller's tail branches on $request->hasSession()
// to decide "keep the cookie session" vs "issue a token".

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::post('/register', [RegisteredUserController::class, 'store'])
    ->middleware('throttle:6,1');

Route::post('/login', [AuthenticatedSessionController::class, 'store'])
    ->middleware('throttle:login');

Route::post('/two-factor-challenge', [TwoFactorChallengeController::class, 'store'])
    ->middleware('throttle:two-factor');

Route::post('/logout', [AuthenticatedSessionController::class, 'destroy'])
    ->middleware('auth:sanctum');

Route::post('/forgot-password', [PasswordResetLinkController::class, 'store'])
    ->middleware('throttle:6,1');

Route::post('/reset-password', [NewPasswordController::class, 'store'])
    ->middleware('throttle:6,1');

Route::post('/email/verification-notification', [EmailVerificationNotificationController::class, 'store'])
    ->middleware(['auth:sanctum', 'throttle:6,1']);

Route::middleware('auth:sanctum')->group(function () {
    // {handle} is the bare handle — the frontend strips the leading @ from
    // its /@{handle} profile URLs before calling this.
    Route::get('/profiles/{handle}', [ProfileController::class, 'show']);

    // Throttled: an email change triggers a verification mail, so this
    // would otherwise be an unmetered mail-send primitive.
    Route::put('/user/profile-information', [ProfileInformationController::class, 'update'])
        ->middleware('throttle:6,1');

    Route::put('/user/password', [PasswordController::class, 'update'])
        ->middleware('throttle:6,1');

    // POST (not PUT): multipart file uploads only parse reliably on POST.
    Route::post('/user/avatar', [AvatarController::class, 'update'])
        ->middleware('throttle:6,1');
    Route::delete('/user/avatar', [AvatarController::class, 'destroy'])
        ->middleware('throttle:6,1');

    // current_password is re-checked inline on every sensitive action below
    // instead of a session-based "confirm password" grace window, since a
    // grace window can't work for stateless bearer-token clients.
    Route::post('/user/two-factor-authentication', [TwoFactorAuthenticationController::class, 'store'])
        ->middleware('throttle:6,1');
    Route::delete('/user/two-factor-authentication', [TwoFactorAuthenticationController::class, 'destroy'])
        ->middleware('throttle:6,1');
    // Throttled: an unthrottled confirm would let a hijacked session
    // brute-force the 6-digit TOTP against a pending secret and be handed
    // the recovery codes in the response.
    Route::post('/user/confirmed-two-factor-authentication', [TwoFactorAuthenticationController::class, 'confirm'])
        ->middleware('throttle:6,1');

    Route::post('/user/two-factor-recovery-codes/view', [RecoveryCodeController::class, 'view'])
        ->middleware('throttle:6,1');
    Route::post('/user/two-factor-recovery-codes/regenerate', [RecoveryCodeController::class, 'regenerate'])
        ->middleware('throttle:6,1');

    Route::get('/user/sessions', [UserSessionController::class, 'index']);
    Route::delete('/user/sessions/tokens/{id}', [UserSessionController::class, 'destroyToken'])
        ->whereNumber('id');
    Route::delete('/user/sessions/browser/{id}', [UserSessionController::class, 'destroySession']);
    Route::post('/user/sessions/logout-others', [UserSessionController::class, 'logoutOthers'])
        ->middleware('throttle:6,1');

    Route::delete('/user', [AccountController::class, 'destroy'])
        ->middleware('throttle:6,1');
});

// Email verification policy: content-CREATING routes go in this group, so
// unverified users can browse and manage their account but cannot publish.
// Reads and profile/account management stay outside it. The 'verified'
// middleware (EnsureEmailIsVerified) returns 403 JSON on both transports;
// VerifiedMiddlewareTest pins that behavior until the first real route
// lands here.
Route::middleware(['auth:sanctum', 'verified'])->group(function () {
    // No content-creating routes exist yet.
});
