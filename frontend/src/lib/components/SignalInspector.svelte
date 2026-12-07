<script>
	import { slide } from 'svelte/transition';
	import {
		formatChannelHz,
		getBandForHz,
		getBinauralFrequencies,
		getIsochronicTiming,
		isOptimalBinauralCarrier
	} from '#lib/audio/presets.js';
	import { getLiveSignalSnapshot } from '#lib/stores/sleep.svelte.js';

	/**
	 * @typedef {'dusk' | 'paper' | 'red'} PaletteMode
	 * @typedef {{
	 *   playing: boolean,
	 *   mode: 'binaural' | 'isochronic',
	 *   beatHz: number,
	 *   carrierHz: number,
	 *   paletteMode: PaletteMode,
	 *   presetReference?: string | null
	 * }} Props
	 */

	/** @type {Props} */
	let { playing, mode, beatHz, carrierHz, paletteMode, presetReference = null } = $props();

	let open = $state(false);
	let canvas = $state(/** @type {HTMLCanvasElement | undefined} */ (undefined));
	let measuredLeftHz = $state(0);
	let measuredRightHz = $state(0);
	let measuredBeatHz = $state(0);
	let sampleRate = $state(48000);

	let band = $derived(getBandForHz(beatHz));
	let stereo = $derived(getBinauralFrequencies(carrierHz, beatHz));
	let isoTiming = $derived(getIsochronicTiming(beatHz));
	let optimalCarrier = $derived(isOptimalBinauralCarrier(carrierHz));

	let traceColors = $derived(
		paletteMode === 'red'
			? {
					axis: 'rgba(168, 30, 0, 0.35)',
					left: '#ff3600',
					right: '#ff6600',
					preview: 'rgba(255, 54, 0, 0.5)'
				}
			: paletteMode === 'paper'
				? {
						axis: 'rgba(101, 107, 118, 0.28)',
						left: '#14171f',
						right: '#2b4f9e',
						preview: 'rgba(20, 23, 31, 0.45)'
					}
				: {
						axis: 'rgba(93, 111, 136, 0.25)',
						left: '#e54953',
						right: '#7ea8e8',
						preview: 'rgba(229, 73, 83, 0.45)'
					}
	);

	$effect(() => {
		if (!open || !canvas) return;
		const el = canvas;
		const ctx = el.getContext('2d');
		if (!ctx) return;

		let rafId = 0;
		let frame = 0;

		function draw() {
			if (!ctx) return;
			const c = ctx;
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			const w = el.clientWidth || 480;
			const h = el.clientHeight || 96;
			const pw = Math.round(w * dpr);
			const ph = Math.round(h * dpr);
			if (el.width !== pw || el.height !== ph) {
				el.width = pw;
				el.height = ph;
			}

			const snapshot = playing ? getLiveSignalSnapshot() : null;
			if (snapshot && frame % 12 === 0) {
				sampleRate = snapshot.sampleRate;
				measuredLeftHz = snapshot.leftPeakHz;
				measuredRightHz = snapshot.rightPeakHz;
				measuredBeatHz = snapshot.measuredBeatHz;
			}
			frame++;

			const colors = traceColors;

			c.save();
			c.scale(dpr, dpr);
			c.clearRect(0, 0, w, h);

			// Center zero-axis
			c.strokeStyle = colors.axis;
			c.lineWidth = 1;
			c.beginPath();
			c.moveTo(0, h / 2);
			c.lineTo(w, h / 2);
			c.stroke();

			if (snapshot) {
				const drawTrace = (
					/** @type {Float32Array} */ data,
					/** @type {string} */ color,
					dashed = false
				) => {
					c.strokeStyle = color;
					c.lineWidth = 1.5;
					c.setLineDash(dashed ? [4, 3] : []);
					c.beginPath();
					const len = data.length;
					for (let i = 0; i < len; i++) {
						const x = (i / (len - 1)) * w;
						const y = h / 2 - data[i] * (h * 0.38);
						if (i === 0) c.moveTo(x, y);
						else c.lineTo(x, y);
					}
					c.stroke();
					c.setLineDash([]);
				};
				drawTrace(snapshot.leftWave, colors.left, false);
				if (mode === 'binaural') {
					drawTrace(snapshot.rightWave, colors.right, true);
				}
			} else {
				// Clean mathematical preview when paused (shows one wave window).
				c.strokeStyle = colors.preview;
				c.lineWidth = 1.25;
				c.beginPath();
				for (let i = 0; i < w; i++) {
					const t = i / w;
					const yVal =
						mode === 'binaural'
							? Math.sin(t * Math.PI * 10)
							: Math.sin(t * Math.PI * 24) * (t % 0.5 < 0.25 ? 1 : 0);
					const y = h / 2 - yVal * (h * 0.34);
					if (i === 0) c.moveTo(i, y);
					else c.lineTo(i, y);
				}
				c.stroke();
			}

			c.restore();
			rafId = requestAnimationFrame(draw);
		}

		rafId = requestAnimationFrame(draw);
		return () => cancelAnimationFrame(rafId);
	});
</script>

<section
	class="rounded-2xl border border-ink-800 bg-ink-900/60"
	aria-label="Live signal verification"
>
	<button
		type="button"
		onclick={() => (open = !open)}
		aria-expanded={open}
		class="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 px-5 py-3.5 text-left text-xs font-medium text-ink-300 transition-colors hover:text-ink-100"
	>
		<span class="flex items-center gap-2">
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.6"
				class="size-4 shrink-0 text-lynx-400"
				aria-hidden="true"
			>
				<path stroke-linecap="round" stroke-linejoin="round" d="M3 12h3l2.25-6 3.5 12L14 9l2 3h5" />
			</svg>
			<span>Signal verification &amp; wave specs</span>
		</span>
		<span class="flex shrink-0 items-center gap-2 text-[11px] text-ink-400 tabular-nums">
			<span>T = {stereo.periodMs.toFixed(1)} ms</span>
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.6"
				class={`size-3.5 text-ink-500 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
				aria-hidden="true"
			>
				<path stroke-linecap="round" stroke-linejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
			</svg>
		</span>
	</button>

	{#if open}
		<div transition:slide={{ duration: 220 }} class="border-t border-ink-800/80 px-5 py-4">
			<div class="space-y-4">
				<!-- Live oscilloscope tapped off the pure stereo Web Audio bus -->
				<div>
					<div class="mb-1.5 flex items-center justify-between gap-2 text-[11px] text-ink-400">
						<span>
							{playing
								? `Live Web Audio output (${(sampleRate / 1000).toFixed(1)} kHz, pre-noise)`
								: 'Press Begin to inspect live FFT & waveform'}
						</span>
						{#if mode === 'binaural'}
							<span class="flex shrink-0 items-center gap-3 text-ink-300">
								<span class="inline-flex items-center gap-1.5">
									<span
										class="inline-block w-3.5 border-t-2"
										style:border-color={traceColors.left}
										aria-hidden="true"
									></span>L
								</span>
								<span class="inline-flex items-center gap-1.5">
									<span
										class="inline-block w-3.5 border-t-2 border-dashed"
										style:border-color={traceColors.right}
										aria-hidden="true"
									></span>R
								</span>
							</span>
						{/if}
					</div>
					<canvas
						bind:this={canvas}
						aria-hidden="true"
						class="h-24 w-full rounded-xl border border-ink-800 bg-ink-950/90"
					></canvas>
				</div>

				<!-- Quantitative wavelength & accuracy metrics -->
				<div class="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
					<div class="rounded-xl border border-ink-800/80 bg-ink-950/60 p-2.5">
						<p class="text-[11px] tracking-wider text-ink-400 uppercase">Wave period (T)</p>
						<p class="mt-0.5 text-sm font-medium text-ink-100 tabular-nums">
							{stereo.periodMs.toFixed(1)} ms
						</p>
						<p class="text-[11px] text-ink-400 tabular-nums">{beatHz.toFixed(1)} cycles/sec</p>
					</div>

					{#if mode === 'binaural'}
						<div class="rounded-xl border border-ink-800/80 bg-ink-950/60 p-2.5">
							<p class="text-[11px] tracking-wider text-ink-400 uppercase">Left / Right</p>
							<p class="mt-0.5 text-sm font-medium text-ink-100 tabular-nums">
								{formatChannelHz(stereo.leftHz)} / {formatChannelHz(stereo.rightHz)}
							</p>
							<p class="text-[11px] text-ink-400 tabular-nums">
								{#if playing && measuredLeftHz > 0}
									FFT: {measuredLeftHz.toFixed(1)} / {measuredRightHz.toFixed(1)} Hz
								{:else}
									Pure discrete sines
								{/if}
							</p>
						</div>

						<div class="rounded-xl border border-ink-800/80 bg-ink-950/60 p-2.5">
							<p class="text-[11px] tracking-wider text-ink-400 uppercase">Beat Δf</p>
							<p class="mt-0.5 text-sm font-medium text-lynx-300 tabular-nums">
								{stereo.beatHz.toFixed(2)} Hz
							</p>
							<p class="text-[11px] text-ink-400 tabular-nums">
								{#if playing && measuredBeatHz > 0}
									Measured: {measuredBeatHz.toFixed(2)} Hz
								{:else}
									Zero L/R crosstalk
								{/if}
							</p>
						</div>

						<div class="rounded-xl border border-ink-800/80 bg-ink-950/60 p-2.5">
							<p class="text-[11px] tracking-wider text-ink-400 uppercase">Carrier zone</p>
							<p
								class={`mt-0.5 text-sm font-medium ${optimalCarrier ? 'text-lynx-300' : 'text-ink-200'}`}
							>
								{optimalCarrier ? 'Optimal' : 'Warm low'}
							</p>
							<p class="text-[11px] text-ink-400">200–500 Hz peak lock</p>
						</div>
					{:else}
						<div class="rounded-xl border border-ink-800/80 bg-ink-950/60 p-2.5">
							<p class="text-[11px] tracking-wider text-ink-400 uppercase">Carrier tone</p>
							<p class="mt-0.5 text-sm font-medium text-ink-100 tabular-nums">{carrierHz} Hz</p>
							<p class="text-[11px] text-ink-400 tabular-nums">
								{#if playing && measuredLeftHz > 0}
									FFT: {measuredLeftHz.toFixed(1)} Hz
								{:else}
									Pure sine carrier
								{/if}
							</p>
						</div>

						<div class="rounded-xl border border-ink-800/80 bg-ink-950/60 p-2.5">
							<p class="text-[11px] tracking-wider text-ink-400 uppercase">Depth / Duty</p>
							<p class="mt-0.5 text-sm font-medium text-lynx-300 tabular-nums">100% · 50%</p>
							<p class="text-[11px] text-ink-400">Silence-to-peak ASSR</p>
						</div>

						<div class="rounded-xl border border-ink-800/80 bg-ink-950/60 p-2.5">
							<p class="text-[11px] tracking-wider text-ink-400 uppercase">Hann ramp</p>
							<p class="mt-0.5 text-sm font-medium text-ink-100 tabular-nums">
								{isoTiming.rampMs.toFixed(0)} ms
							</p>
							<p class="text-[11px] text-ink-400">Zero-click envelope</p>
						</div>
					{/if}
				</div>

				<!-- Peer-reviewed study notes -->
				<div class="space-y-1.5 text-xs leading-relaxed text-ink-400">
					{#if presetReference}
						<p>
							<span class="font-medium text-ink-200">Session basis:</span>
							{presetReference}
						</p>
					{/if}
					<p>
						<span class="font-medium text-ink-200">Research basis:</span>
						{band.studyNote}
					</p>
				</div>
			</div>
		</div>
	{/if}
</section>
