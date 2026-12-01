# DECISIONS.md

Running log of decisions made during the LSC Stack platform upgrade. Newest milestone last. Each entry records what was decided, why, and anything a later session must know.

## P0 (2026-07-31)

- The P0 report lived in `INVENTORY.md` (retired in the 2026-08-10 hardening pass — see git history for the snapshot). No decisions beyond documenting reality; discrepancies were listed in its section 13.

## P1: security debt (2026-07-31)

1. **composer.lock bump committed** (user decision at kickoff). The working tree carried an uncommitted framework bump v13.21.1 to v13.23.0 whose vendor was already installed and green; committed as its own housekeeping commit rather than reverted.
2. **Forgot-password anti-enumeration** (user approved with the P1 scope): `/api/forgot-password` now returns the `passwords.sent` success message unconditionally, including for unknown emails and broker-throttled retries. This changed existing controller behavior (previously a distinct 422 for unknown emails); no existing test asserted the old behavior, one new test pins the new one.
3. **Token expiration default: 43200 minutes (30 days)** via `SANCTUM_TOKEN_EXPIRATION`, set in dev `.env` as well as the production template so dev exercises the same behavior. Unset means tokens never expire (pinned by test).
4. **Pruning scope**: expired tokens are swept per-user on successful login (both the password path and the 2FA challenge path) via `App\Actions\Auth\PruneExpiredTokens`, per the build prompt. A global scheduled `sanctum:prune-expired` was deliberately not added (see Deferred ideas).
5. **TRUSTED_PROXIES parsing lives in `bootstrap/app.php` via `env()`**. Consequence for production: with `config:cache`, `.env` files are not loaded, so the variable must be a real process env var. The prod compose files use `env_file: .env`, which injects it, so this holds; anyone changing that mechanism must re-check.
6. **No migration for previously stored native tokens**: moving from webview `localStorage` to `@capacitor/preferences` silently drops any token stored by the old code, forcing a one-time re-login. Accepted because the boilerplate has no production users.
7. **Session-expired UX**: a one-shot `authState.notice` rendered on the login screen, set by the 401 interceptor in `apiFetch` (only while a user was believed logged in) and by `fetchCurrentUser` on cold start (only if a stored token existed, so web guests never see it). Cleared on the next successful login.
8. **Verified-email policy**: the `verified` middleware applies to content-creating routes only; reads, browsing, and account management stay open to unverified users. Wired as an empty `['auth:sanctum', 'verified']` group in `routes/api.php`, documented in `CLAUDE.md`, behavior pinned by `VerifiedMiddlewareTest` (403 JSON on both transports). Uses the framework's built-in `verified` alias; no custom middleware.
9. **Environment correction**: the machine moved back to a WSL2-resident checkout. The Playwright browser cache documented in `CLAUDE.md` was absent and re-created (`chromium-headless-shell` via `playwright-core`). Dev DB re-seeded; `planetcheck` E2E user re-registered.
10. **CLAUDE.md updated** (docs, not behavior): new bullets for the verification policy, token expiration and the 401 path, and trusted proxies; the api.js bullet and the "shortcuts to revisit" list now reflect the Preferences-based token storage.

### Deferred ideas

- ~~Scheduled `sanctum:prune-expired` in `routes/console.php`~~ — done in the 2026-08-10 hardening pass.
- `apiFetch` sends `Authorization: Bearer null` when no token is stored on native (pre-existing quirk); harmless today, tidy up when the client is next touched.
- ~~CI frontend `check`/`lint` are `continue-on-error` with known failures~~ — zeroed out and gating since the 2026-08-10 hardening pass.

## Boilerplate hardening pass (2026-08-10)

Full-stack audit + fixes to make the template production-adoptable. Key decisions:

1. **INVENTORY.md retired (deleted).** It was a point-in-time P0 snapshot whose route tables and version pins rot immediately; durable content lives in CLAUDE.md, `_docs/walkthrough.md`, and the test suite. Recover via git history if ever needed.
2. **E2E credential moved out of tracked files** into untracked `CLAUDE.local.md` (gitignored); the old password was rotated in the dev DB since it exists in pushed history. History rewrite deliberately skipped — dev-only local-DB credential, not worth rewriting shared history.
3. **`TRUSTED_PROXIES` moved from `env()` in `bootstrap/app.php` to `config/trustedproxy.php`** — the framework's `TrustProxies` middleware reads it at request time, so it now survives `config:cache` on any deploy platform (the old `env()` call silently returned null under a cached config unless the var was a real process env var).
4. **Auth mail is queued** (`QueuedVerifyEmail`/`QueuedResetPassword`); dev default is `QUEUE_CONNECTION=sync` (no worker in the Sail stack — mail sends inline), production uses `database` + the existing worker container.
5. **Avatar upload added** (the last missing Jetstream-parity feature): `avatar_path` column, `POST/DELETE /api/user/avatar`, public-disk storage, `avatar_url` appended to user/profile payloads; client downscales to 512px JPEG so upload is one gesture.
6. **Breaking response-contract changes** landed together with their frontend consumers: recovery-codes endpoints now return `{recovery_codes: [...]}` (was a bare array), resend-verification returns 200 (was a body-carrying 204 that Symfony stripped), failed verification links redirect to `/email-verified?error=expired|invalid` (was a raw framework 403 page).
7. **PHP story canonicalized**: runtime is 8.5 everywhere (Sail, prod Dockerfile, CI); `composer.json` keeps `^8.3` as a floor only.
8. **Frontend check/lint zeroed out and CI gates them**; `svelte/no-navigation-without-resolve` disabled by policy (adapter-static SPA + Capacitor, `paths.base` never set). Vitest added (jsdom + testing-library) with starter tests.
9. **Production builds fail without `VITE_API_BASE`** (`vite.config.ts` guard; `ALLOW_DEFAULT_API_BASE=1` is the CI/emulator escape hatch) — kills the silent ships-pointing-at-localhost footgun.
10. **Route-group guards** (`(app)`/`(guest)`) replace per-page `onMount` redirects; URLs unchanged.
11. **Native polish**: Android cleartext scoped to `10.0.2.2`/`localhost` via `network_security_config.xml` (release-safe); `@capacitor/app` back-button, splash-screen and status-bar wiring in `src/lib/client/native.js`; `@capacitor/assets` pipeline with committed placeholder art sources in `frontend/assets/`.
12. **Rename checklist** lives in `_docs/RENAMING.md`; no rename script (runs once per project; pbxproj/package-dir mutation has high blast radius). Community-health files (CONTRIBUTING, ISSUE_TEMPLATE, …) deliberately skipped for a personal template.
13. **Out of scope, recorded**: teams, API-token CRUD UI, deep links/App Links (email links cannot open the native app yet), PWA/service worker, i18n/light mode, Larastan, OpenAPI, API versioning, soft-delete/GDPR export, security-notification emails, history squash, Playwright e2e.
