# neuron.red

**Most sleep wave apps out there aren't generating the waves correctly.**

`neuron.red` is a brainwave sleep studio that synthesizes pure, research-grade **binaural beats** and **isochronic tones** live in the Web Audio API—with zero lossy MP3 compression, zero stereo crosstalk, an automated acoustic DSP verification suite, a live real-time FFT oscilloscope, and a zero-blue-light **Red-Shift** bedroom interface.

---

## Features 

- **Pure Binaural Beats (Headphones):** Symmetrical stereo synthesis (`carrier - beat/2` left, `carrier + beat/2` right) routed through an explicit 2-channel discrete stereo bus (`channelInterpretation = 'discrete'`) with no shared stereo compressor or reverb to introduce cross-channel AM pumping.
- **Study-Grade Isochronic Tones (Speakers & Headphones):** Audio-rate triangle LFO driving a 2048-point odd-symmetric raised-cosine (Hann) `WaveShaperNode` (`4×` oversampled), locking in **100% modulation depth** (true silence to peak), an exact **50% duty cycle**, and smooth **10–30 ms click-free ramps**.
- **All Four Brainwave Bands + Curated Sleep Presets:** Delta (`0.5–4.0 Hz`, plus manual sub-delta down to `0.1 Hz`), Theta (`4.0–8.0 Hz`), Alpha (`8.0–13.0 Hz`), and Beta (`13.0–30.0 Hz`) with live sliders for beat frequency (`0.1–30.0 Hz`), carrier pitch (`100–500 Hz`, highlighting the 200–500 Hz optimal binaural window), perceptual master volume, and an optional seamless brown-noise floor.
- **Live Signal Verification & Oscilloscope:** Expandable real-time inspector tapped directly off the pre-noise stereo wave bus via dual 16384-point `AnalyserNode`s, displaying live L/R waveforms, measured FFT carrier frequencies, exact beat difference (`Δf`), wave period (`T` in ms), and study notes.
- **Bedroom-First UX:**
  - **Red-Shift Night Mode:** Off by default (Midnight Crimson), with a one-tap toggle into true zero-blue (`B = 00`) long-wavelength red on pure `#000000` OLED black (`data-night-shift="red"`, remembered in `localStorage` and restored pre-paint before hydration) to protect melatonin in a dark bedroom.
  - **Breathing Orb Visualizer:** Soft concentric rings paced to a band-tuned inhale/exhale cycle (`prefers-reduced-motion` aware).
  - **Dim Screen Veil:** Blacks out the entire interface on pure `#000000` OLED black, showing only a faint tap-anywhere cue (or press `Esc`) to brighten.
  - **Sleep Timer up to 8 Hours:** `∞ Off`, `15m`, `30m`, `45m`, `1h`, `1.5h`, `2h`, `3h`, `4h`, `6h`, and `8h` with a gentle 30-second fade-out before stopping, plus optional Screen Wake Lock and lock-screen Media Session controls.
- **Full-Stack Auth & Native Ready:** Guest-friendly out of the box (no account required to listen), backed by a complete headless Laravel 13 Sanctum/Fortify API (login, 2FA/TOTP, recovery codes, sessions, profiles) and Capacitor mobile wrappers (`red.neuron.app`).

---

## Research Basis & Wave Specs

| Preset | Band | Beat Hz | Wave Period (`T`) | Carrier | Reference |
| --- | --- | --- | --- | --- | --- |
| **Ultra-Slow N3** | Delta (`δ`) | `0.5 Hz` | `2000.0 ms` | `200 Hz` (`199.75 / 200.25`) | AASM Stage N3 lower boundary (`0.5 Hz`) |
| **Slow-Wave N3** | Delta (`δ`) | `1.0 Hz` | `1000.0 ms` | `200 Hz` (`199.5 / 200.5`) | AASM Stage N3 Slow-Wave Sleep (`0.5–2.0 Hz`) |
| **Deep Delta** | Delta (`δ`) | `2.0 Hz` | `500.0 ms` | `220 Hz` (`219.0 / 221.0`) | AASM Stage N3 upper boundary (`2.0 Hz`) |
| **Clinical Delta** | Delta (`δ`) | `3.0 Hz` | `333.3 ms` | `250 Hz` (`248.5 / 251.5`) | Jirakittayakorn & Wongsawat (2018), *Frontiers in Human Neuroscience* |
| **N1 Theta Drift** | Theta (`θ`) | `6.0 Hz` | `166.7 ms` | `250 Hz` (`247.0 / 253.0`) | AASM Stage N1 light-sleep transition (`4–7 Hz`) |
| **Alpha Unwind** | Alpha (`α`) | `10.0 Hz` | `100.0 ms` | `250 Hz` (`245.0 / 255.0`) | AASM relaxed eyes-closed wakefulness (`8–13 Hz`) |

Automated PCM acoustic verification lives in `frontend/src/lib/audio/verification.js` and `frontend/src/lib/audio/verification.test.js`, validating rendered waveforms across `0.1–30.0 Hz` via Hann-windowed Goertzel DFT and two-pass quadrature (I/Q) envelope demodulation:
- **Binaural:** carrier & beat Δf error `< 0.01 Hz`, wave period error `< 0.5%`, 2nd harmonic suppression `< -70 dB`, per-ear amplitude ripple `< 0.5%`.
- **Isochronic:** carrier error `< 0.05 Hz`, pulse rate error `< 0.02 Hz`, modulation depth `> 99%`, duty cycle `50.0% ± 1.5%`, out-of-band click splatter `< -55 dB`.

---

## Stack

- **`frontend/`** — SvelteKit 3 / Svelte 5 (runes) SPA built with `adapter-static`, wrapped in Capacitor (`red.neuron.app`) for Android & iOS. Tailwind CSS 4, Web Audio API.
- **`backend/`** — Laravel 13 (PHP 8.5) JSON API with Sanctum + Fortify actions and Postgres, running via Laravel Sail (Docker) in dev and the included Docker stack in production.

---

## Local Development

Requirements: **Node 22+** (see `frontend/.nvmrc`). Docker is only needed if you want to run the Laravel backend for accounts/auth.

### Quick start (sleep studio only — no Docker required)

```sh
cd frontend
npm install
npm run dev       # SPA at http://localhost:5180
```

### Full stack (with accounts & API backend)

```sh
# Backend — first run
cd backend
composer setup                    # .env, key, migrations, storage link
./vendor/bin/sail up -d           # API at http://localhost:8180, Postgres at :5480
./vendor/bin/sail artisan db:seed # seeded dev users (test@example.com / password)

# Frontend
cd ../frontend
npm install
npm run dev                       # SPA pinned to http://localhost:5180
```

The dev server is pinned to port **5180** (`strictPort` in `vite.config.ts`) so Sanctum cookie auth and CORS match `backend/.env`.

### Checks & Tests

```sh
# Frontend (from frontend/)
npm run check     # svelte-check (0 errors)
npm run lint      # prettier --check + eslint
npm test          # vitest (including acoustic DSP verification suite)
npm run format    # prettier --write
npm run build     # static build into build/ (static-only by default; set VITE_API_BASE to enable accounts)

# Backend (from backend/)
./vendor/bin/sail artisan test
./vendor/bin/sail bin pint
```

---

## Mobile (Capacitor)

Bundle ID: `red.neuron.app` · Display name: `neuron.red`

```sh
cd frontend
npm run build   # static-only by default, or set VITE_API_BASE in frontend/.env for accounts
npx cap sync android && npx cap open android   # or: ios
```

Replace the source icons and splash screens in `frontend/assets/` and run `npm run assets` to regenerate native assets before a store release.

---

## Production

- **Frontend (Static / GitHub Pages):** Runs in static-only mode by default when `VITE_API_BASE` is unset (login/account UI is hidden and disabled, no backend required). Pushes to `main` run the backend and frontend test suites first and then deploy `frontend/build/` via `.github/workflows/ci.yml`.
- **Backend (Optional, for accounts):** Set production values in `backend/.env` (`APP_ENV=production`, `APP_DEBUG=false`, `TRUSTED_PROXIES`, `SESSION_SECURE_COOKIE=true`, `SANCTUM_STATEFUL_DOMAINS`, `CORS_ALLOWED_ORIGINS`, `FRONTEND_URL`, `QUEUE_CONNECTION=database`, real `MAIL_*` credentials), run `docker compose -f compose.prod.yaml up -d --build` behind TLS, and set `VITE_API_BASE` (e.g. `https://api.neuron.red`) in your build environment / GitHub Actions repository variables to re-enable accounts.

---

## License

MIT — see [LICENSE](LICENSE).
