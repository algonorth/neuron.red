<script>
	import { onMount } from 'svelte';
	import { formatRemaining, getBandForHz } from '#lib/audio/presets.js';

	/**
	 * @typedef {{
	 *   playing: boolean,
	 *   beatHz: number,
	 *   nightShift: 'midnight' | 'red',
	 *   dimmed: boolean,
	 *   timerMinutes: number,
	 *   remainingSec: number,
	 *   fadingOut: boolean,
	 *   onToggle: () => void
	 * }} Props
	 */

	/** @type {Props} */
	let { playing, beatHz, nightShift, dimmed, timerMinutes, remainingSec, fadingOut, onToggle } =
		$props();

	let canvas = $state(/** @type {HTMLCanvasElement | undefined} */ (undefined));
	let breathCue = $state('Inhale');

	let band = $derived(getBandForHz(beatHz));
	let timerText = $derived(timerMinutes > 0 ? formatRemaining(remainingSec) : null);

	/**
	 * Palette for each brainwave band in Midnight vs Red-Shift mode.
	 * Red-Shift removes blue channel emission entirely for dark-room melatonin safety.
	 *
	 * @param {string} bandId
	 * @param {'midnight' | 'red'} shift
	 */
	function getPalette(bandId, shift) {
		if (shift === 'red') {
			return {
				core: [220, 26, 0],
				halo: [150, 12, 0],
				ring: [245, 42, 0]
			};
		}
		switch (bandId) {
			case 'delta':
				return { core: [207, 48, 58], halo: [126, 48, 108], ring: [229, 73, 83] };
			case 'theta':
				return { core: [216, 58, 76], halo: [104, 62, 146], ring: [240, 100, 114] };
			case 'alpha':
				return { core: [224, 70, 74], halo: [92, 92, 138], ring: [246, 118, 122] };
			default:
				return { core: [232, 82, 88], halo: [110, 96, 152], ring: [255, 142, 149] };
		}
	}

	onMount(() => {
		const el = canvas;
		if (!el) return;
		const ctx = el.getContext('2d');
		if (!ctx) return;

		const reducedMotionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
		let reducedMotion = reducedMotionQuery?.matches ?? false;
		const onMotionChange = (/** @type {MediaQueryListEvent} */ e) => {
			reducedMotion = e.matches;
		};
		reducedMotionQuery?.addEventListener?.('change', onMotionChange);

		let rafId = 0;
		let startTime = performance.now();
		let lastCue = 'Inhale';

		/** @param {number} now */
		function draw(now) {
			if (!el || !ctx) return;
			if (dimmed) {
				if (!reducedMotion) {
					rafId = requestAnimationFrame(draw);
				}
				return;
			}
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			const size = el.clientWidth || 300;
			const targetPx = Math.round(size * dpr);
			if (el.width !== targetPx || el.height !== targetPx) {
				el.width = targetPx;
				el.height = targetPx;
			}

			ctx.save();
			ctx.scale(dpr, dpr);
			ctx.clearRect(0, 0, size, size);

			const cx = size / 2;
			const cy = size / 2;
			const elapsed = (now - startTime) / 1000;

			// Breathing cycle: smooth asymmetric inhale/exhale tuned to the band.
			const currentBand = getBandForHz(beatHz);
			const inhale = currentBand.breathInSec;
			const exhale = currentBand.breathOutSec;
			const cycle = inhale + exhale;

			let breath = 0.25;
			if (playing && !reducedMotion) {
				const phase = elapsed % cycle;
				if (phase < inhale) {
					const t = phase / inhale;
					breath = 0.5 - 0.5 * Math.cos(t * Math.PI);
					if (lastCue !== 'Inhale') {
						lastCue = 'Inhale';
						breathCue = 'Inhale';
					}
				} else {
					const t = (phase - inhale) / exhale;
					breath = 0.5 + 0.5 * Math.cos(t * Math.PI);
					if (lastCue !== 'Exhale') {
						lastCue = 'Exhale';
						breathCue = 'Exhale';
					}
				}
			} else if (!playing && !reducedMotion) {
				// Very faint idle pulse so the canvas feels alive yet restful.
				breath = 0.18 + 0.08 * (0.5 + 0.5 * Math.sin(elapsed * 0.55));
			}

			// Subtle entrainment shimmer: at low Delta/Theta it reflects the real Hz,
			// gently attenuated above 6 Hz to prevent any harsh flicker/strobing.
			const safeVisualHz = Math.min(beatHz, 4.5);
			const shimmerAmp = playing && !reducedMotion ? (beatHz <= 6 ? 0.045 : 0.018) : 0;
			const shimmer = shimmerAmp * Math.sin(elapsed * safeVisualHz * Math.PI * 2);

			const palette = getPalette(currentBand.id, nightShift);
			const dimFactor = dimmed ? 0.52 : 1;
			const baseAlpha = (playing ? 1 : 0.55) * dimFactor;

			// 1. Ambient outer halo
			const haloRadius = size * (0.37 + breath * 0.1 + shimmer * 0.2);
			const haloGrad = ctx.createRadialGradient(cx, cy, size * 0.06, cx, cy, haloRadius);
			haloGrad.addColorStop(
				0,
				`rgba(${palette.core[0]}, ${palette.core[1]}, ${palette.core[2]}, ${(0.24 * baseAlpha).toFixed(3)})`
			);
			haloGrad.addColorStop(
				0.55,
				`rgba(${palette.halo[0]}, ${palette.halo[1]}, ${palette.halo[2]}, ${(0.11 * baseAlpha).toFixed(3)})`
			);
			haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
			ctx.fillStyle = haloGrad;
			ctx.beginPath();
			ctx.arc(cx, cy, haloRadius, 0, Math.PI * 2);
			ctx.fill();

			// 2. Three concentric breathing rings
			for (let i = 0; i < 3; i++) {
				const offset = i * 0.065;
				const ringRadius = size * (0.245 + offset + breath * (0.055 + i * 0.016) + shimmer * 0.12);
				const ringAlpha = ((0.3 - i * 0.085) * (0.75 + breath * 0.35) * baseAlpha).toFixed(3);
				ctx.strokeStyle = `rgba(${palette.ring[0]}, ${palette.ring[1]}, ${palette.ring[2]}, ${ringAlpha})`;
				ctx.lineWidth = i === 0 ? 1.5 : 1;
				ctx.beginPath();
				ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
				ctx.stroke();
			}

			// 3. Soft inner glow behind the play control
			const innerRadius = size * (0.21 + breath * 0.025);
			const innerGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, innerRadius);
			innerGrad.addColorStop(
				0,
				`rgba(${palette.core[0]}, ${palette.core[1]}, ${palette.core[2]}, ${(0.18 * baseAlpha).toFixed(3)})`
			);
			innerGrad.addColorStop(
				0.85,
				`rgba(${palette.core[0]}, ${palette.core[1]}, ${palette.core[2]}, ${(0.05 * baseAlpha).toFixed(3)})`
			);
			innerGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
			ctx.fillStyle = innerGrad;
			ctx.beginPath();
			ctx.arc(cx, cy, innerRadius, 0, Math.PI * 2);
			ctx.fill();

			ctx.restore();

			if (!reducedMotion) {
				rafId = requestAnimationFrame(draw);
			}
		}

		rafId = requestAnimationFrame(draw);

		return () => {
			cancelAnimationFrame(rafId);
			reducedMotionQuery?.removeEventListener?.('change', onMotionChange);
		};
	});
</script>

<div class="relative mx-auto flex size-72 items-center justify-center sm:size-80">
	<canvas
		bind:this={canvas}
		aria-hidden="true"
		class="pointer-events-none absolute inset-0 size-full"
	></canvas>

	<button
		type="button"
		onclick={onToggle}
		aria-label={playing ? 'Pause sleep waves' : 'Play sleep waves'}
		aria-pressed={playing}
		class={`group relative z-10 flex size-44 cursor-pointer flex-col items-center justify-center rounded-full border transition-all duration-500 active:scale-[0.98] sm:size-48 ${
			playing
				? 'border-lynx-500/45 bg-ink-900/75 shadow-[0_0_48px_-12px_var(--color-lynx-500)]'
				: 'border-lynx-500/50 bg-ink-900/90 shadow-[0_0_40px_-12px_var(--color-lynx-500)] hover:border-lynx-400/75 hover:bg-ink-900 hover:shadow-[0_0_52px_-10px_var(--color-lynx-500)]'
		} ${dimmed ? 'opacity-80' : ''}`}
	>
		<span class="text-xs font-medium tracking-[0.18em] text-lynx-400 uppercase">
			{band.symbol}
			{beatHz < 0.5 ? 'Sub-Delta' : band.name}
		</span>

		<span class="mt-1 text-3xl font-light tracking-tight text-ink-100 tabular-nums sm:text-4xl">
			{beatHz.toFixed(1)}<span class="ml-0.5 text-base font-normal text-ink-400">Hz</span>
		</span>

		<span
			class={`mt-3 flex items-center gap-1.5 rounded-full transition-all duration-300 ${
				playing
					? 'border border-ink-700/70 bg-ink-950/70 px-3 py-1 text-xs font-medium text-ink-200 group-hover:border-lynx-500/50 group-hover:text-lynx-300'
					: 'bg-lynx-500 px-4 py-1.5 text-xs font-semibold tracking-wide text-on-accent shadow-[0_4px_20px_-4px_var(--color-lynx-500)] group-hover:scale-[1.04] group-hover:bg-lynx-400 sm:text-sm'
			}`}
		>
			{#if playing}
				<svg
					viewBox="0 0 24 24"
					fill="currentColor"
					class="size-3.5 text-lynx-400"
					aria-hidden="true"
				>
					<rect x="6" y="5" width="4" height="14" rx="1" />
					<rect x="14" y="5" width="4" height="14" rx="1" />
				</svg>
				<span>{fadingOut ? 'Fading…' : breathCue}</span>
			{:else}
				<svg viewBox="0 0 24 24" fill="currentColor" class="size-3.5" aria-hidden="true">
					<path
						d="M8 5.14v13.72a1 1 0 0 0 1.53.85l10.67-6.86a1 1 0 0 0 0-1.7L9.53 4.29A1 1 0 0 0 8 5.14Z"
					/>
				</svg>
				<span>Begin</span>
			{/if}
		</span>

		{#if timerText && playing}
			<span class="mt-2 text-[11px] tracking-wider text-ink-400 tabular-nums">
				{timerText} left
			</span>
		{/if}
	</button>
</div>
