# Frontend — SvelteKit SPA + Capacitor

The client half of **neuron.red**. See the [root README](../README.md) for the full picture.

Pure SPA (no SSR): `adapter-static` with an `index.html` fallback, wrapped in Capacitor for Android/iOS. All SvelteKit options live in `vite.config.ts` — SvelteKit 3 no longer supports `svelte.config.js`. Every API call goes through `src/lib/api.js`, which picks cookie or bearer-token transport per platform.

## Commands

```sh
npm run dev      # dev server — must end up on port 5180 (pinned; backend expects it)
npm run check    # svelte-check
npm run lint     # prettier --check + eslint
npm test         # vitest
npm run format   # prettier --write
npm run build    # static build into build/
```

## Configuration

`VITE_API_BASE` (see `.env.example`) sets the API origin at build time. Unset, dev defaults apply: `http://localhost:8180`, or `http://10.0.2.2:8180` on the Android emulator. **Production builds fail if it's unset** — `ALLOW_DEFAULT_API_BASE=1` bypasses the guard for CI and emulator builds only.

## Mobile

```sh
npm run build
npx cap sync android && npx cap open android   # or: ios
```

Icons/splash regenerate from `assets/` via `npm run assets`. Native status-bar, splash and back-button behavior lives in `src/lib/client/native.js`.
