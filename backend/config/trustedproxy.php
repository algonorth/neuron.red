<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Trusted Proxies
    |--------------------------------------------------------------------------
    |
    | Behind a TLS-terminating proxy, client IP and scheme arrive in
    | X-Forwarded-* headers. Without this, every rate limiter keys on
    | the proxy's IP (one shared bucket for all users) and signed
    | verification URLs are generated as http:// and fail validation.
    |
    | TRUSTED_PROXIES is a comma-separated list of proxy IPs/CIDRs
    | (or '*' to trust every upstream, which is only safe when the app
    | is reachable exclusively through the proxy). Unset means no proxy
    | is trusted and X-Forwarded-* headers are ignored, which is the
    | right default for dev, where clients hit the app directly.
    |
    | The framework's TrustProxies middleware reads this config at request
    | time and parses comma-lists and '*' natively — unlike an env() call
    | in bootstrap/app.php, it survives config:cache. The `?: null` keeps
    | an empty env value from trusting [''].
    |
    */

    'proxies' => env('TRUSTED_PROXIES') ?: null,

];
