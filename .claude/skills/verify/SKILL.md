---
name: verify
description: Drive the frontend in a headless browser to verify UI changes at runtime.
---

# Verifying frontend changes

Surface: the SPA at `http://localhost:5174` (dev server usually already
running; if not: `npm run dev` from `frontend/`, port is pinned — see
CLAUDE.md). Backend must be up (Sail containers).

## Headless browser handle

No playwright in the repo — install `playwright-core` into the session
scratchpad (`npm init -y && npm install playwright-core`); browser builds are
already cached in `~/.cache/ms-playwright/` (including `extra-libs/`, the
rootlessly-extracted system libs).

```js
const browser = await chromium.launch({
	headless: true,
	env: { ...process.env, LD_LIBRARY_PATH: `${process.env.HOME}/.cache/ms-playwright/extra-libs` },
	args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox']
});
```

Log in through the real form on `/` with the persistent E2E user
`planetcheck@example.com` (never delete it) — password in `CLAUDE.local.md`
at the repo root (untracked; see .gitignore).

## Gotchas

- A freshly installed `playwright-core` may want a newer browser build than
  the cache has — pass `executablePath` pointing at the cached
  `chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell`
  instead of downloading.
- Emails in `laravel.log` are quoted-printable: unwrap `=\n` line breaks and
  `=3D` → `=` before extracting URLs.

- **SwiftShader renders at ~3–4 fps** (~270ms/frame) — don't mistake that for
  jank; measure a baseline before judging animation smoothness.
- **`page.screenshot()` takes ~800ms** here even with a small `clip` — fine
  for before/after states, useless for tracing motion.
- A guest-session 401 from the initial `fetchCurrentUser` is normal noise.
