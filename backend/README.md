# Backend — Laravel JSON API

The API half of **neuron.red**. See the [root README](../README.md) for the full picture.

Headless Laravel 13: every endpoint lives under `/api/*` (plus the signed email-verification link in `routes/web.php`). Sanctum's `statefulApi()` lets the same routes serve cookie-session browser clients and bearer-token native clients — controllers branch on `$request->hasSession()`.

## Commands (via Sail)

```sh
./vendor/bin/sail up -d                     # start the dev stack
./vendor/bin/sail artisan test              # run tests
./vendor/bin/sail artisan test --filter=X   # single test
./vendor/bin/sail bin pint                  # format
```

After editing `.env`, restart Sail (`sail down && sail up -d`) — env values are baked in at container start.

## Production

`Dockerfile` + `compose.prod.yaml` provide the full stack (php-fpm, nginx, queue worker, scheduler, Postgres). See the root README's Production section.
