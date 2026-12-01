# Codebase Walkthrough

## The big picture

Two independent apps in one repo, no shared tooling: [backend/](../backend) is a Laravel 13 headless JSON API (Sanctum + Fortify actions, Postgres, runs in Sail/Docker), and [frontend/](../frontend) is a SvelteKit 3 / Svelte 5 static SPA that gets wrapped in Capacitor for Android/iOS. The whole boilerplate is really one idea executed carefully: **Jetstream-level auth (login, register, TOTP 2FA + recovery codes, password reset, email verification, session/device management, account deletion) built headless, served to both the browser and the native app through the same `/api/*` routes.**

The trick that makes that work is in [bootstrap/app.php](../backend/bootstrap/app.php): `$middleware->statefulApi()`. That makes `auth:sanctum` accept *either* a session cookie (browser, with CSRF) or a bearer token (Capacitor app) on the same route. Every auth controller then ends with the same branch — `if ($request->hasSession())` keep the cookie session, `else` mint a Sanctum personal access token. Once you internalize that one pattern, every controller in the backend reads the same way.

## Backend

### Bootstrapping and wiring

- [bootstrap/app.php](../backend/bootstrap/app.php) — two middleware decisions: `statefulApi()` (the dual-transport trick) and `throttleApi()` (baseline 60/min on all of `/api`). It also forces JSON error rendering for `api/*`. Proxy trust is config-driven: [config/trustedproxy.php](../backend/config/trustedproxy.php) reads `TRUSTED_PROXIES` (comma-separated IPs/CIDRs or `*`) at request time, so it survives `config:cache`; unset trusts nothing (without it, behind a TLS proxy every rate limiter would key on the proxy IP and signed URLs would generate as `http://`).
- [AppServiceProvider.php](../backend/app/Providers/AppServiceProvider.php) — the most load-bearing small file:
  - `register()` calls `Fortify::ignoreRoutes()`. **Fortify contributes zero routes here** — it's used purely as a library of action classes (`EnableTwoFactorAuthentication`, `ConfirmTwoFactorAuthentication`, etc.) and container bindings (`TwoFactorAuthenticationProvider`). Don't expect `/login` or Fortify views to exist.
  - `boot()` points password-reset emails at the SPA (`FRONTEND_URL/reset-password?token=...&email=...`), sets the password policy (`min 8 + uncompromised()`, i.e. checked against HaveIBeenPwned), and defines three custom rate limiters:
    - `api`: 60/min per user id (or IP for guests).
    - `login`: 5/min keyed by **email+IP** (lowercased/transliterated so case/unicode variants can't dodge the bucket). One attacker can't lock a victim out from many IPs, and one IP can't spray many accounts.
    - `two-factor`: 5/min keyed by **pending-login+IP** — session `login.id` for web, the `challenge` token for mobile — because the 2FA request carries no email. If you touch throttling, preserve these keys.

### Routes

[routes/api.php](../backend/routes/api.php) is the entire API surface — worth reading top to bottom, the comments explain each throttle. Guest endpoints: `/register`, `/login`, `/two-factor-challenge`, `/forgot-password`, `/reset-password`. Behind `auth:sanctum`: `/user`, `/logout`, profile read/update, password update, the 2FA lifecycle, recovery codes, sessions, and account deletion. Almost everything sensitive carries `throttle:6,1` for a specific stated reason (e.g. profile update sends verification mail — otherwise an unmetered mail-send primitive; 2FA confirm — otherwise a hijacked session could brute-force the 6-digit TOTP and be handed recovery codes).

[routes/web.php](../backend/routes/web.php) has exactly two routes: a JSON hello at `/` and the **signed email-verification link** — the only endpoint a real browser navigates to directly (clicked from an email), which is why it can't live under the SPA's fetch layer. It verifies the signature + a `hash_equals` sha1-of-email check, then redirects to the SPA's `/email-verified` page — including on failure (`?error=expired|invalid`), so a bad link never dead-ends on a framework error page.

### The login flow (the heart of it)

[AttemptToAuthenticate.php](../backend/app/Actions/Auth/AttemptToAuthenticate.php) validates credentials with `Auth::validate()` — deliberately **without logging in**. A user with 2FA enabled must never be authenticated, even transiently, before passing the challenge (`Auth::attempt()` would fire Login events and cycle remember tokens for a half-authenticated user).

[AuthenticatedSessionController.php](../backend/app/Http/Controllers/Auth/AuthenticatedSessionController.php) then branches three ways:

1. **2FA user, web**: stash `login.id` in the session, return `{two_factor: true}`.
2. **2FA user, mobile**: no session to stash in, so generate a random 40-char `challenge` token, cache it → user id for 5 minutes, return `{two_factor: true, challenge}`.
3. **No 2FA**: web gets `Auth::login()` + session regeneration; mobile gets `createToken('mobile')` and a plaintext bearer token.

[TwoFactorChallengeController.php](../backend/app/Http/Controllers/Auth/TwoFactorChallengeController.php) is the second step: recover the pending user id from session or cache, verify via [VerifyTwoFactorCode.php](../backend/app/Actions/Auth/VerifyTwoFactorCode.php) (TOTP through Fortify's provider, or a recovery code compared with `hash_equals` — timing-safe, since recovery codes are credentials — and consumed on use), then the same web/mobile completion branch. The mobile path forgets the cache entry so a challenge token is single-use.

### The "no confirm-password grace window" doctrine

Jetstream normally lets you confirm your password once and act freely for a few minutes, tracked in the session. That can't work for stateless token clients — so this codebase re-validates `current_password` **inline in each sensitive request** using the `current_password:sanctum` rule: enable/disable 2FA, view/regenerate recovery codes, logout-others, delete account, change password, and change email ([ProfileInformationController.php](../backend/app/Http/Controllers/ProfileInformationController.php) requires it only when the email actually changes, since an email change is effectively an account transfer; it also un-verifies and re-sends verification). 2FA *confirm* is the one exception — the TOTP code itself is proof, matching Fortify's convention.

### Session/device management and revocation hygiene

[UserSessionController.php](../backend/app/Http/Controllers/UserSessionController.php) is subtle and worth knowing well:

- "Devices" = rows in `personal_access_tokens` (mobile logins). "Browser sessions" = rows in the database `sessions` table. A cookie request's own token is Sanctum's in-memory `TransientToken`, so for web clients `currentTokenId` is null and every token row correctly shows as "another device".
- Session ids are credentials (they're what the session cookie wraps), so the API only ever exposes a **sha256 digest** of each session id; revocation resolves the digest back to the real id server-side with `hash_equals`.

Revocation is consistently aggressive: password change ([PasswordController.php](../backend/app/Http/Controllers/PasswordController.php)) and password reset ([NewPasswordController.php](../backend/app/Http/Controllers/Auth/NewPasswordController.php)) both nuke all other tokens and sessions (reset nukes *all* of them — it's account recovery, assume compromise). Account deletion ([AccountController.php](../backend/app/Http/Controllers/AccountController.php)) deletes tokens + sessions + user in one transaction, explicitly, because those tables have no FK cascade.

### Users, handles, profiles

[User.php](../backend/app/Models/User.php) uses Laravel 13 attribute syntax (`#[Fillable]`, `#[Hidden]`) plus a `$hidden` array that hides 2FA secrets but deliberately keeps `two_factor_confirmed_at` visible — the frontend uses it to know 2FA is on. The one domain addition is `handle`:

- `User::handleRules()` is the **single source of handle validation**: 3–20 chars, `^[a-z0-9][a-z0-9_-]*$`. Handles are stored lowercase, and every caller (registration in [CreateNewUser.php](../backend/app/Actions/Auth/CreateNewUser.php), profile update) lowercases input *before* validating so the `unique` check compares the stored form.
- The [migration](../backend/database/migrations/2026_07_17_120000_add_handle_to_users_table.php) backfills existing users with slugged, uniquified handles before making the column non-null unique.
- [ProfileController.php](../backend/app/Http/Controllers/ProfileController.php) (`GET /api/profiles/{handle}`, auth-required) returns an explicit field subset — handle, name, joined_at — **never the User model**, which would leak emails to other users.

[DatabaseSeeder.php](../backend/database/seeders/DatabaseSeeder.php) creates `test@example.com` / `password` only in `local`/`testing` — the guard is deliberate so a known-credential account can't exist in production.

### Tests

90+ feature tests in [tests/Feature/](../backend/tests/Feature) covering the whole auth surface on both transports (session and token paths), plus avatars, registration, CSRF behavior, the `/api/user` contract shape, trusted proxies, and the maintenance schedule. Run via `docker exec neuron-laravel.test-1 php artisan test` — **there's no PHP on the host**, everything goes through the Sail container.

## Frontend

### Build & config

Everything lives in [vite.config.ts](../frontend/vite.config.ts) — there is **no `svelte.config.js`** (SvelteKit 3 no longer supports one). Three decisions in it: port **5180 with `strictPort`** (the backend's `SANCTUM_STATEFUL_DOMAINS`/CORS pin this exact origin — a different port breaks cookie auth with 419/401s, so it fails loudly instead of drifting), forced runes mode, and adapter-static with `fallback: 'index.html'` (Capacitor packages `build/` and needs the SPA fallback). SSR is off globally in [+layout.js](../frontend/src/routes/+layout.js).

### The API client — the other half of the dual-transport design

[src/lib/api.js](../frontend/src/lib/api.js) is the **single** API client; every endpoint is a function here, never an inline fetch in a component. Its structure mirrors the backend exactly:

- `resolveApiBase()`: `VITE_API_BASE` env override → `http://10.0.2.2:8180` on the Android emulator (alias for host localhost) → `http://localhost:8180`.
- `guestFetch()` for unauthenticated POSTs: on web it first hits `/sanctum/csrf-cookie`, then sends `credentials: 'include'` + `X-XSRF-TOKEN` read from the cookie; native skips all that and just POSTs JSON.
- `apiFetch()` for authenticated calls: native attaches `Authorization: Bearer` from the async adapter in [tokenStorage.js](../frontend/src/lib/tokenStorage.js) (`@capacitor/preferences` — native storage on device); web attaches cookies + CSRF token on mutating methods.
- `login()` returns `{twoFactor, challenge}` when the backend says a challenge is needed; `twoFactorChallenge()` echoes the challenge token back on native. Token storage/cleanup happens in `login`/`register`/`logout`/`deleteAccount`.
- `parseError()` normalizes Laravel validation responses into an `ApiError` (`.errors` field map, `.status`, first-error `.message`) — every page's catch block runs the throw through `asApiError()`, so error UI is uniformly typed.

### Auth state

[auth.svelte.js](../frontend/src/lib/stores/auth.svelte.js) is the whole store: `$state({ user, loaded })` with a JSDoc typedef of the user JSON. The key design choice is in [+layout.js](../frontend/src/routes/+layout.js): `fetchCurrentUser()` runs in the root `load()`, **not** `onMount` — with SSR off, SvelteKit still waits for `load()` before mounting anything, so the tree never paints with stale/guessed auth state on refresh. [+layout.svelte](../frontend/src/routes/+layout.svelte) then switches: logged in → [AppShell](../frontend/src/lib/components/AppShell.svelte) wraps the page; guest → bare page. Route protection lives in the layout groups: `(app)/+layout.js` bounces guests to `/`, `(guest)/+layout.js` bounces logged-in users home — pages inherit the guard by placement, and the group names never appear in URLs.

### The shell and components

- [AppShell.svelte](../frontend/src/lib/components/AppShell.svelte) — the biggest frontend file. Gemini-style chrome: mobile off-canvas drawer, desktop sidebar that collapses to an icon rail, bottom profile row (avatar links to `/@handle`) with a gear menu (Account settings, Active sessions, Log out). The animation comments matter if you touch it: expanded/collapsed controls exist as *pairs* that crossfade in place with `inert` toggling, labels animate `max-width` so collapse reads as one motion, and the shell is `h-dvh` with `<main>` as the scroll container so pages get a definite height. `mainNav` is the array to extend when you add real app sections.
- [AccountMenu.svelte](../frontend/src/lib/components/AccountMenu.svelte) — the kebab menu in two variants (`floating` over page corners on md+, `navbar` for the mobile top bar). Hand-rolled rather than Preline because profile pages mount it after Preline's per-navigation `autoInit()` has already run.
- [PasswordConfirmModal.svelte](../frontend/src/lib/components/PasswordConfirmModal.svelte) — reusable "type your password to confirm" modal (a Preline overlay), used for delete-account and logout-others. This is the UI counterpart of the backend's inline `current_password` doctrine.

### Pages

- [+page.svelte](../frontend/src/routes/+page.svelte) — dual-purpose: guest login form (with a web-only "Stay signed in" checkbox) / logged-in placeholder ("Replace this page with your app"). The resend-verification banner is [VerifyEmailBanner](../frontend/src/lib/components/VerifyEmailBanner.svelte), rendered by AppShell on every authenticated page.
- Guest pages live in `(guest)/`: [register](../frontend/src/routes/(guest)/register/+page.svelte), [forgot-password](../frontend/src/routes/(guest)/forgot-password/+page.svelte), [reset-password](../frontend/src/routes/(guest)/reset-password/+page.svelte) (reads `token`/`email` from the query string the email link carries), [two-factor-challenge](../frontend/src/routes/(guest)/two-factor-challenge/+page.svelte) (TOTP or recovery-code mode toggle; carries the mobile `challenge` from the login redirect's query string). [email-verified](../frontend/src/routes/email-verified/+page.svelte) stays ungrouped (serves either auth state) and renders success or the `?error=expired|invalid` cards from the backend redirect.
- [profile](../frontend/src/routes/(app)/profile/+page.svelte) — the account-settings page: avatar (one-gesture pick → client downscale → upload, via [avatar.js](../frontend/src/lib/avatar.js) and [Avatar.svelte](../frontend/src/lib/components/Avatar.svelte)), profile info (current-password field appears reactively only when the email differs from `authState`), password change, the full 2FA lifecycle (enable → QR SVG + manual setup key → confirm code → recovery codes shown once → view/regenerate/disable), and the delete-account danger zone.
- [sessions](../frontend/src/routes/(app)/sessions/+page.svelte) — lists devices (tokens) and browser sessions with "This device/session" badges; revoking is an inline two-step confirm (no native dialogs).
- [/@handle](../frontend/src/routes/(app)/[handle=handle]/+page.svelte) — profile pages with a **literal @ in the URL**, matched by the `handle` matcher in [src/params.js](../frontend/src/params.js) (same regex shape as the backend rules, which keeps `/@...` from swallowing real routes). The `$effect` handles direct /@a → /@b navigation with a staleness flag, and 404s render a friendly "no one here" state via the `err.status` that `fetchProfile` attaches. Unknown routes in general hit [+error.svelte](../frontend/src/routes/+error.svelte).

### Styling & Preline

Tailwind 4, CSS-first: no `tailwind.config.js`; everything is in [app.css](../frontend/src/app.css) — the Preline variants import + `@source`, class-based dark mode (forced on via `class="dark"` in [app.html](../frontend/src/app.html)), and the design tokens: `ink-*` (cool blue-cast darks) and `lynx-*` (amber accent — "the lynx's eye", spent sparingly on primary actions/focus/links). Preline's JS loads client-side only ([hooks.client.js](../frontend/src/hooks.client.js) → `import 'preline'`), and `window.HSStaticMethods?.autoInit()` runs on mount and after every navigation in the layout — any new interactive Preline component depends on that.

## Things to know before shipping

Deliberate local-dev shortcuts, all flagged in code/CLAUDE.md: plain HTTP everywhere (production needs HTTPS + updated `SANCTUM_STATEFUL_DOMAINS`, `SESSION_DOMAIN`, `CORS_ALLOWED_ORIGINS` — cookie auth is picky); [capacitor.config.ts](../frontend/capacitor.config.ts) still says `com.example.helloworld` (see [RENAMING.md](RENAMING.md)). All origin config is env-driven — [config/cors.php](../backend/config/cors.php) defaults to `http://localhost:5180` when `CORS_ALLOWED_ORIGINS` is unset, and the frontend's origin is `VITE_API_BASE`, so production needs env changes only, no source edits.

The two invariants most likely to bite you if forgotten: **port 5180 is load-bearing** on both sides of the stack, and **restart Sail after editing `backend/.env`** (env values are baked in at container start).
