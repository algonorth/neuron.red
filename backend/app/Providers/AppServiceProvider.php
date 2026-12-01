<?php

namespace App\Providers;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Laravel\Fortify\Fortify;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        // We only use Fortify's Action classes and container bindings
        // (TwoFactorAuthenticationProvider, etc.), not its own routes/views —
        // those are auto-discovered otherwise and would shadow bare paths
        // like /login with view-less, unthrottled-by-us endpoints. All
        // providers' register() runs before any boot(), so this is
        // guaranteed to take effect before FortifyServiceProvider::boot()
        // checks the flag.
        Fortify::ignoreRoutes();
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        ResetPassword::createUrlUsing(function (object $notifiable, string $token) {
            return config('app.frontend_url')
                .'/reset-password?token='.$token
                .'&email='.urlencode($notifiable->getEmailForPasswordReset());
        });

        Password::defaults(fn () => Password::min(8)->uncompromised());

        // Baseline for all /api routes, applied group-wide via throttleApi()
        // in bootstrap/app.php — the framework registers no default 'api'
        // limiter, so throttleApi() without this definition would 500.
        // Keyed per user when authenticated, per IP for guests.
        RateLimiter::for('api', function (Request $request) {
            return Limit::perMinute(60)->by($request->user()?->id ?: $request->ip());
        });

        // Keyed by email+IP (Fortify's own convention) so one attacker can't
        // lock a victim out by hammering their email from many IPs, and a
        // single IP can't brute-force many accounts unthrottled either.
        // Lowercased/transliterated so case or unicode variants of the same
        // address can't be used to dodge the bucket.
        RateLimiter::for('login', function (Request $request) {
            $email = Str::transliterate(Str::lower((string) $request->input('email')));

            return Limit::perMinute(5)->by($email.'|'.$request->ip());
        });

        // The 2FA challenge request carries no email — key it by the pending
        // user ID (session login.id for cookie clients, resolved from the
        // challenge cache entry for mobile) plus IP, so minting multiple
        // challenge tokens via repeated logins cannot multiply the rate-limit
        // buckets for one account. A slightly wider per-user cap also limits
        // distributed brute-forcing across IPs.
        RateLimiter::for('two-factor', function (Request $request) {
            if ($request->hasSession()) {
                $pending = (string) $request->session()->get('login.id');
            } else {
                $challenge = (string) $request->input('challenge');
                $resolved = $challenge !== '' ? Cache::get("two_factor_challenge:{$challenge}") : null;
                $pending = $resolved !== null ? (string) $resolved : $challenge;
            }

            return [
                Limit::perMinute(5)->by($pending.'|'.$request->ip()),
                Limit::perMinute(10)->by('two-factor-user:'.$pending),
            ];
        });
    }
}
