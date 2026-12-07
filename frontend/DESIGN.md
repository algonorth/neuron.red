# neuron.red Frontend Design System

Reference recipes for the `neuron.red` Svelte 5 + Tailwind 4 interface. All styling is CSS-first in `src/app.css` using the single `ink-*` / `lynx-*` token scale remapped across three palettes.

## 1. Three Palettes Over One Scale

- **Dark (Dusk, default — `.dark` on `<html>`)**: Midnight Crimson. Cool blue-cast darks (`ink-950` `#0a0e16` → `ink-100` `#e9eef6`) with low-green crimson accent (`lynx-500` `#cf303a`).
- **Light (Paper — `:root:not(.dark)`)**: Warm paper (`#f4f3ef`), white cards (`#ffffff`), near-black ink (`#14171f`) as primary accent, and ink-blue links (`#2b4f9e`).
- **Red-Shift (`:root[data-night-shift='red']`)**: Strict zero-blue (`B = 00` on every token) long-wavelength red on `#000000` OLED black. `@custom-variant dark` includes `[data-night-shift='red']`, so dark-only elevation/glow utilities stay active even when Red-Shift is toggled over Paper.

### Contrast & Typography Floor

- Minimum UI copy size is `11px` (`text-[11px]`).
- Use `text-ink-400` (≥4.5:1 across Dusk, Paper, and Red-Shift) as the floor for readable informational text; reserve `text-ink-500` for decorative separators and non-essential icons.
- Never use raw `red-500` utilities—use `red-400` tokens so Paper and Red-Shift remapping stays zero-blue.

## 2. Three-Palette Canvas Rule

Any `<canvas>` component (`BreathingOrb`, `SignalInspector`) must accept `paletteMode: 'dusk' | 'paper' | 'red'` derived from `sleepState.nightShift` and `theme.dark`:

- **Dusk**: per-band crimson/violet orb; `#e54953` (L) / `#7ea8e8` (R) traces.
- **Paper**: ink (`#14171f`) rings & L trace with ink-blue (`#2b4f9e`) halo & R trace.
- **Red-Shift**: strictly `B = 00` reds, with dashed R channel (`setLineDash([4, 3])`) and matching dashed legend swatch so L/R remain distinguishable without hue separation.

## 3. Sleep Slider (`.sleep-slider`)

Defined in `src/app.css`:

- `2.75rem` (44px) hit height over a `6px` rounded track.
- Pass `style:--fill="${pct}%"` to paint the active fill (`linear-gradient` on WebKit, `::-moz-range-progress` on Firefox).
- Thumb scales to `22px` under `@media (pointer: coarse)` with `-0.5625rem` WebKit centering.
- For the beat frequency slider, map `0.1–30.0 Hz` through `beatHzToSliderPos` / `sliderPosToBeatHz` (`src/lib/audio/presets.js`) so Delta, Theta, Alpha, and Beta each own 25% of the track with exact boundary stops at 0 / 25 / 50 / 75 / 100%, direct Hz keyboard stepping, and `aria-valuetext`.

## 4. Native Radio Groups

Use `<fieldset>` + `<legend class="sr-only">` + `<input type="radio" class="peer sr-only">` + styled `<span>` with `peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-lynx-500` for single-choice pickers (Entrainment mode, Sessions, Brainwave band, ThemePicker). This gives native arrow-key navigation and single Tab-stop ergonomics.

## 5. Disclosure Cards

Collapsible panels (`FineTune`, `SignalInspector`, `AboutWaves`) share one shell:

- `rounded-2xl border border-ink-800 bg-ink-900/60`
- Full-width `min-h-12` header button with `aria-expanded`, leading `lynx-400` icon, right-aligned live summary, and rotating chevron.
- Body expands with `transition:slide={{ duration: 220 }}`.

## 6. Persistent Playback Reachability

- **Desktop (`lg+`)**: two-column layout (`lg:grid-cols-[minmax(0,22rem)_1fr]`) with a sticky left column (`lg:sticky lg:top-6`) holding the hero orb, delivery mode, and mix/timer controls.
- **Mobile (`<lg`)**: `NowPlayingBar.svelte` fixed to the bottom with `pb-[calc(env(safe-area-inset-bottom)+0.625rem)]`, toggled via `IntersectionObserver` when the hero orb leaves the viewport. Every play trigger calls `togglePlayback()` synchronously in the click handler to keep iOS/Safari Web Audio unlock intact.
