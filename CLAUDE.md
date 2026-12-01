# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository layout

Two independent apps, no shared root tooling:

- `backend/` — Laravel 13 (PHP 8.5) JSON API. Sanctum + Fortify (actions only), Postgres, runs via Laravel Sail (Docker).
- `frontend/` — SvelteKit 3 / Svelte 5 (runes) SPA, built with adapter-static and wrapped in Capacitor for Android/iOS. Tailwind CSS 4, Preline UI components.

## Dev environment & commands

Host is WSL2 (Ubuntu) with Docker Desktop; the repo lives on the Linux filesystem. **There is no PHP on the host.** The backend runs in Sail containers (`neuron-laravel.test-1`, `neuron-pgsql-1`), usually already up. Run all PHP/artisan/composer commands through Docker:

```sh
docker exec neuron-laravel.test-1 php artisan test                      # all tests
docker exec neuron-laravel.test-1 php artisan test --filter=SomeTest    # single test
docker exec neuron-laravel.test-1 php artisan migrate
docker exec neuron-laravel.test-1 ./vendor/bin/pint                     # PHP formatter
```

Equivalently, from `backend/`: `./vendor/bin/sail artisan ...` (the user's shell also has a `sail` alias). After changing `backend/.env`, restart the containers (`sail down && sail up -d`) — Sail bakes env values in at start.

The backend serves at `http://localhost:8180` (`APP_PORT=8180`). Database is Postgres (`DB_HOST=pgsql` inside the Docker network, forwarded to host `127.0.0.1:5480`). Ports stay separate from `rusti.red` (`80`/`5432`/`5174`) and `calico.red` (`8190`/`5490`/`5190`). Seeded test user: `test@example.com` / `password` (the dev DB copy's password may have drifted from the seeded value — don't rely on it for automation).

**Persistent E2E user** for browser automation and API smoke tests: `planetcheck@example.com` (handle `planetcheck`, profile at `/@planetcheck`) — **password lives in `CLAUDE.local.md`** at the repo root (untracked; see .gitignore). It lives in the dev database — **do not delete it**; if the account or the local file is ever missing, re-register once via `POST /api/register` and record the new password in `CLAUDE.local.md`. Headless-browser testing works on this machine via `playwright-core` + the chromium build cached in `~/.cache/ms-playwright/` (WebGL needs `--use-angle=swiftshader --enable-unsafe-swiftshader`; the missing system libs can be fetched rootlessly with `apt-get download` + `dpkg -x` and `LD_LIBRARY_PATH`).

Usual workflow: `sail up -d` from `backend/`, then `npm run dev` from `frontend/`.

Frontend (run on host, from `frontend/`):

```sh
npm run dev                  # dev server; must end up on port 5180 (see below)
npm run check                # svelte-check / typecheck (kept at 0 errors — CI gates it)
npm run lint                 # prettier --check + eslint (also gating)
npm test                     # vitest (jsdom + testing-library)
npm run format               # prettier --write
npm run build                # static build into build/ (what Capacitor packages)
npm run assets               # regenerate native icons/splash from assets/ sources
```

The port matters: the dev server is pinned to 5180 (`server.strictPort` in `vite.config.ts`) because the backend pins the same origin in `.env` — `SANCTUM_STATEFUL_DOMAINS`, `FRONTEND_URL`, and `CORS_ALLOWED_ORIGINS` (the latter is optional in dev: `config/cors.php` defaults to `http://localhost:5180` when unset). A frontend on any other port fails cookie auth (CORS / 419 / 401); if the port must change, update those env values and restart Sail. In production all frontend-origin config is env-driven — no source edits; the frontend's API origin is likewise `VITE_API_BASE` (see `frontend/.env.example`), defaulting to `http://localhost:8180` for dev. **Production builds fail if `VITE_API_BASE` is unset** (guard in `vite.config.ts`); `ALLOW_DEFAULT_API_BASE=1` bypasses it for CI and emulator builds only.

There is no `svelte.config.js` (SvelteKit 3 no longer supports one): all SvelteKit options (adapter-static + `fallback: 'index.html'`, forced runes mode) are top-level options of the `sveltekit()` call in `vite.config.ts`. `tsconfig.json` extends the generated `$app/tsconfig` (which supplies `allowJs`/`checkJs`) and declares its own `include`. App code imports from `src/lib` via the `#lib/*` Node subpath import declared in `package.json` `imports` — SvelteKit 3 removed the `$lib` alias.

Mobile builds (after `npm run build`):

```sh
npx cap sync android && npx cap open android   # then run from Android Studio
```

The Android emulator reaches the backend via `http://10.0.2.2:8180` (alias for host localhost); the iOS simulator uses `http://localhost:8180` directly — both handled in `src/lib/api.js`.

## Architecture

### Auth: one API surface, two transports

The core design (see memory of past sessions and comments in `backend/routes/api.php`): Jetstream-feature-parity auth (login with remember-me, register, 2FA/TOTP + recovery codes with QR **and** manual setup key, password reset, email verification, session/token management, avatar upload, account deletion) built headless, serving **both** the browser SPA and the Capacitor native app **through the same `/api/*` routes**. Auth mail is queued (`app/Notifications/Queued*`; dev runs `QUEUE_CONNECTION=sync`, prod uses `database` + the worker container); maintenance pruning is scheduled in `routes/console.php`.

- `bootstrap/app.php` enables `$middleware->statefulApi()`, so `auth:sanctum` transparently accepts either a session cookie (browser, with CSRF) or a bearer token (native app).
- Controllers branch on `$request->hasSession()` at the tail: cookie clients keep their session, sessionless clients get a Sanctum personal access token (`AuthenticatedSessionController` is the reference example).
- **Fortify registers no routes.** `AppServiceProvider::register()` calls `Fortify::ignoreRoutes()`; Fortify is used only for its action classes and container bindings (e.g. `TwoFactorAuthenticationProvider`). Don't add Fortify config/views expecting its routes to exist.
- `routes/web.php` contains only the signed email-verification link (clicked from a real email); everything else lives in `routes/api.php`.
- No "confirm password" grace window: sensitive actions (enable/disable 2FA, view/regenerate recovery codes, delete account, logout-others) re-validate `current_password` inline in each request, because a session grace window can't work for stateless token clients.
- 2FA login is a two-step challenge: web stores `login.id` in the session; mobile gets a short-lived cache-backed `challenge` token it must echo back. Rate limiters in `AppServiceProvider::boot()` are custom-keyed (login by email+IP, 2FA by pending-login+IP) — preserve those keys if touching throttling.
- Email verification policy: content-creating routes belong in the `['auth:sanctum', 'verified']` group at the bottom of `routes/api.php`; reads, browsing, and profile/account management stay outside it, so unverified users can look around but cannot publish. `VerifiedMiddlewareTest` pins the 403-on-both-transports behavior.
- Sanctum token expiration is env-driven (`SANCTUM_TOKEN_EXPIRATION`, minutes). On every successful login (password or 2FA challenge), `PruneExpiredTokens` sweeps that user's expired tokens. The frontend treats any 401 on an authenticated call as an expired session: it clears stored credentials and returns to the login screen with a notice (see `handleUnauthenticated` in `src/lib/api.js`).
- Trusted proxies are env-driven (`TRUSTED_PROXIES`, comma-separated IPs/CIDRs or `*`) via `config/trustedproxy.php` — a config file, not `env()` in bootstrap, so it survives `config:cache`. Unset trusts nothing, which is correct for dev. In production, set it to the load balancer's address and make the app reachable only through that proxy.
- Avatars: `POST/DELETE /api/user/avatar` (multipart, image ≤5MB — the client already downscales to 512px JPEG in `src/lib/avatar.js` so upload is one gesture). Stored on the `public` disk under `avatars/`; `avatar_url` is appended to user and profile payloads; `avatar_path` stays hidden.

### Profiles

- Every user has a unique `handle` (stored lowercase, without the @). `User::handleRules()` is the single source of handle validation; callers lowercase input *before* validating so `unique` checks compare the stored form. `GET /api/profiles/{handle}` (auth-required) returns only public fields — never the User model, which would leak the email.
- Profile pages live at `/@{handle}` — literal @ in the URL, matched by the `handle` matcher in `src/params.js` + `src/routes/[handle=handle]/+page.svelte`. Currently a simple identity card (name, handle, joined date).
- The logged-in landing page (`src/routes/+page.svelte`) is a placeholder hello page — replace it with the real app.

### Frontend

- Pure SPA: `ssr = false` in `src/routes/+layout.js`; adapter-static with `fallback: 'index.html'` (required by Capacitor) and forced runes mode are both configured in `vite.config.ts`.
- `src/lib/api.js` is the **single** API client — every endpoint call lives here. It branches on `Capacitor.isNativePlatform()`: web uses `credentials: 'include'` + `X-XSRF-TOKEN` (fetching `/sanctum/csrf-cookie` first for guest POSTs); native uses a bearer token persisted through the async adapter in `src/lib/tokenStorage.js` (`@capacitor/preferences`, which is native storage on device). API base is `http://localhost:8180` on web and `http://10.0.2.2:8180` on the Android emulator. Add new endpoints as functions in this file, not as inline fetches in components.
- Auth state is a runes store (`src/lib/stores/auth.svelte.js`, `$state({ user, loaded })`), resolved by `fetchCurrentUser()` inside the root `+layout.js` `load()` — deliberately not `onMount` — so the tree never paints with stale auth state. `+layout.svelte` switches between the logged-in `AppShell` and bare guest pages based on `authState.user`.
- Styling is Tailwind 4 CSS-first — there is no `tailwind.config.js`; configuration lives in `src/app.css` (`@import 'tailwindcss'`, `@plugin '@tailwindcss/forms'`, Preline's variants + `@source` for its JS). Theming is class-based via `@custom-variant dark`: Dark (Dusk) is the default (`class="dark"` on `<html>` in `src/app.html`); users pick Light / Dark / System under Appearance on Account settings (`/profile`, `ThemePicker.svelte` → `src/lib/theme.svelte.js`, stored in localStorage `theme`, applied pre-paint by the inline script in `app.html`). Light (Paper) remaps the `ink-*` / `lynx-*` scale under `:root:not(.dark)` in `app.css` per Maquette's roles, so components stay single-theme — style with the scale plus the semantic `link`, `link-hover` and `field` tokens, and reach for `dark:` only where a role differs in shape, not color.
- Preline's JS is loaded client-side only via `src/hooks.client.js` → `src/lib/client/init.js`, and its components need `window.HSStaticMethods?.autoInit()` after mount and after each navigation (already wired in `+layout.svelte`); new interactive Preline components rely on this.
- Route guards live in the layout groups: `(app)/+layout.js` redirects guests, `(guest)/+layout.js` redirects logged-in users — new pages inherit the guard by placement, never by per-page `onMount` checks. URLs are unaffected by the group names.
- Native-shell behavior (status bar, splash hide, Android back button) is in `src/lib/client/native.js`, called from the root layout's `onMount`; it dynamic-imports the Capacitor plugins so the web bundle stays clean. Splash `launchAutoHide` is off in `capacitor.config.ts` — `native.js` hides it after the real first paint.
- Frontend tests are vitest (config inside `vite.config.ts`, jsdom + `@testing-library/svelte`); `*.test.js` files sit next to what they test. `npm run check` is kept at 0 errors under strict `checkJs` — type new code with JSDoc.

## Local-dev-only shortcuts to revisit for production

- Everything is plain HTTP; production needs HTTPS plus updated `SANCTUM_STATEFUL_DOMAINS`, `SESSION_DOMAIN`, and CORS origins (cookie auth is picky about these). Android dev cleartext is already scoped to `10.0.2.2`/`localhost` only (`network_security_config.xml`), so release builds stay HTTPS-only.
- App identity is `neuron.red` (`red.neuron.app` in `capacitor.config.ts`, Android, and iOS). Replace branding icons/splash in `frontend/assets/` and run `npm run assets` before store release.
