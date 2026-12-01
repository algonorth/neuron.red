<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->statefulApi();

        // Baseline limit for every /api route ('api' limiter, defined in
        // AppServiceProvider::boot()); the auth endpoints keep their own
        // stricter per-route throttles on top.
        $middleware->throttleApi();

        // Trusted proxies (TRUSTED_PROXIES) live in config/trustedproxy.php,
        // which the framework's TrustProxies middleware reads at request
        // time — see the comment there.
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*'),
        );
    })->create();
