<?php

use App\Http\Controllers\Auth\VerifyEmailController;
use Illuminate\Support\Facades\Route;

// Headless JSON API — there is no web UI here. The SPA lives at
// FRONTEND_URL; /up is the health check.
Route::get('/', function () {
    return response()->json(['app' => config('app.name')]);
});

// Reached by a real browser clicking the link in the verification email —
// everything else lives in routes/api.php since the SPA (web or Capacitor)
// talks to this backend exclusively over /api. No 'signed' middleware: it
// would 403 with raw framework HTML before the controller runs; the
// controller checks the signature itself and redirects to a styled
// frontend page instead.
Route::get('/email/verify/{id}/{hash}', VerifyEmailController::class)
    ->middleware('throttle:6,1')
    ->name('verification.verify');
