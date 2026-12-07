<script>
	import { slide } from 'svelte/transition';
	import {
		BEAT_SLIDER_MAX,
		BRAINWAVE_BANDS,
		MAX_BEAT_HZ,
		MAX_CARRIER_HZ,
		MIN_BEAT_HZ,
		MIN_CARRIER_HZ,
		beatHzToSliderPos,
		clampBeatHz,
		getBandForHz,
		isOptimalBinauralCarrier,
		sliderPosToBeatHz
	} from '#lib/audio/presets.js';

	/**
	 * Collapsible fine-tuning panel: brainwave band quick-select (including Beta),
	 * band-segmented beat frequency slider (25% track width per band), and carrier
	 * frequency slider.
	 *
	 * @typedef {{
	 *   beatHz: number,
	 *   carrierHz: number,
	 *   onSelectBand: (id: import('#lib/audio/presets.js').BrainwaveBandId) => void,
	 *   onBeatHz: (hz: number) => void,
	 *   onCarrierHz: (hz: number) => void
	 * }} Props
	 */

	/** @type {Props} */
	let { beatHz, carrierHz, onSelectBand, onBeatHz, onCarrierHz } = $props();

	let open = $state(false);

	let activeBand = $derived(getBandForHz(beatHz));
	let beatSliderPos = $derived(beatHzToSliderPos(beatHz));
	let beatFillPct = $derived((beatSliderPos / BEAT_SLIDER_MAX) * 100);
	let carrierFillPct = $derived(
		((carrierHz - MIN_CARRIER_HZ) / (MAX_CARRIER_HZ - MIN_CARRIER_HZ)) * 100
	);
	let carrierLabel = $derived(
		isOptimalBinauralCarrier(carrierHz) ? 'Optimal binaural (200–500 Hz)' : 'Warm low (softer lock)'
	);
	let bandDisplayName = $derived(beatHz < 0.5 ? 'Sub-Delta' : activeBand.name);

	/**
	 * Step directly in Hz rather than slider position units so keyboard control
	 * is always predictable across every band segment.
	 *
	 * @param {KeyboardEvent} e
	 */
	function handleBeatKeydown(e) {
		/** @type {number | null} */
		let next = null;
		if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = clampBeatHz(beatHz + 0.1);
		else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = clampBeatHz(beatHz - 0.1);
		else if (e.key === 'PageUp') next = clampBeatHz(beatHz + 1.0);
		else if (e.key === 'PageDown') next = clampBeatHz(beatHz - 1.0);
		else if (e.key === 'Home') next = MIN_BEAT_HZ;
		else if (e.key === 'End') next = MAX_BEAT_HZ;
		if (next === null) return;
		e.preventDefault();
		onBeatHz(next);
	}
</script>

<section class="rounded-2xl border border-ink-800 bg-ink-900/60" aria-label="Fine-tune frequencies">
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
				<path
					stroke-linecap="round"
					stroke-linejoin="round"
					d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75"
				/>
			</svg>
			<span>Fine-tune</span>
		</span>
		<span class="flex shrink-0 items-center gap-2 text-[11px] text-ink-400 tabular-nums">
			<span>{activeBand.symbol} {beatHz.toFixed(1)} Hz · {carrierHz} Hz</span>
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
			<div class="space-y-5">
				<!-- Brainwave band quick selector (Delta, Theta, Alpha, Beta) -->
				<div>
					<fieldset>
						<legend class="mb-2 text-xs font-medium text-ink-200">Brainwave band</legend>
						<div
							class="grid grid-cols-4 gap-1.5 rounded-xl border border-ink-800 bg-ink-950/70 p-1"
						>
							{#each BRAINWAVE_BANDS as band (band.id)}
								{@const selected = activeBand.id === band.id}
								<label class="cursor-pointer">
									<input
										type="radio"
										name="brainwave-band"
										value={band.id}
										checked={selected}
										onchange={() => onSelectBand(band.id)}
										class="peer sr-only"
									/>
									<span
										class={`flex min-h-11 flex-col items-center justify-center rounded-lg px-2 py-1.5 text-center transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-lynx-500 ${
											selected
												? 'bg-ink-800 text-ink-100 ring-1 ring-lynx-500/40'
												: 'text-ink-400 hover:text-ink-200'
										}`}
									>
										<span
											class={`text-xs font-semibold ${selected ? 'text-lynx-300' : 'text-ink-300'}`}
										>
											{band.symbol}
											{band.name}
										</span>
										<span class="text-[11px] text-ink-400 tabular-nums">
											{band.minHz}–{band.maxHz}
										</span>
									</span>
								</label>
							{/each}
						</div>
					</fieldset>
					<p class="mt-2 text-xs leading-relaxed text-ink-400">
						<span class="font-medium text-ink-200">{activeBand.name}:</span>
						{activeBand.description}
					</p>
				</div>

				<!-- Band-segmented Beat Frequency Slider (25% track width per band) -->
				<div>
					<div class="flex items-baseline justify-between gap-2">
						<label for="beat-hz" class="text-xs font-medium text-ink-200">Beat frequency</label>
						<span class="text-xs font-medium text-lynx-300 tabular-nums">
							{beatHz.toFixed(1)} Hz · {bandDisplayName}
						</span>
					</div>

					<div class="relative mt-1">
						<!-- Band boundary notch marks aligned to exact 25 / 50 / 75% stops -->
						<div
							class="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2"
							aria-hidden="true"
						>
							<span
								class="absolute left-[25%] h-2.5 w-px -translate-x-1/2 -translate-y-1/2 bg-ink-600/80"
							></span>
							<span
								class="absolute left-[50%] h-2.5 w-px -translate-x-1/2 -translate-y-1/2 bg-ink-600/80"
							></span>
							<span
								class="absolute left-[75%] h-2.5 w-px -translate-x-1/2 -translate-y-1/2 bg-ink-600/80"
							></span>
						</div>

						<input
							id="beat-hz"
							type="range"
							class="sleep-slider relative z-10"
							style:--fill={`${beatFillPct.toFixed(2)}%`}
							min="0"
							max={BEAT_SLIDER_MAX}
							step="1"
							value={beatSliderPos}
							aria-valuetext={`${beatHz.toFixed(1)} hertz, ${bandDisplayName}`}
							oninput={(e) => onBeatHz(sliderPosToBeatHz(Number(e.currentTarget.value)))}
							onkeydown={handleBeatKeydown}
						/>
					</div>

					<!-- Centered band symbols in each 25% segment -->
					<div
						class="grid grid-cols-4 text-center text-[11px] font-medium text-ink-400"
						aria-hidden="true"
					>
						<span>δ</span>
						<span>θ</span>
						<span>α</span>
						<span>β</span>
					</div>

					<!-- Mathematically accurate stop ticks at 0 / 25 / 50 / 75 / 100% -->
					<div class="relative mt-0.5 h-4 text-[11px] text-ink-400 tabular-nums" aria-hidden="true">
						<span class="absolute left-0">0.1 Hz</span>
						<span class="absolute left-[25%] -translate-x-1/2">4 Hz</span>
						<span class="absolute left-[50%] -translate-x-1/2">8 Hz</span>
						<span class="absolute left-[75%] -translate-x-1/2">13 Hz</span>
						<span class="absolute right-0">30 Hz</span>
					</div>
				</div>

				<!-- Carrier Frequency -->
				<div>
					<div class="flex items-baseline justify-between gap-2">
						<label for="carrier-hz" class="text-xs font-medium text-ink-200">
							Carrier frequency
						</label>
						<span class="text-xs text-ink-300 tabular-nums">
							{carrierHz} Hz · {carrierLabel}
						</span>
					</div>
					<input
						id="carrier-hz"
						type="range"
						class="sleep-slider"
						style:--fill={`${carrierFillPct.toFixed(2)}%`}
						min={MIN_CARRIER_HZ}
						max={MAX_CARRIER_HZ}
						step="1"
						value={carrierHz}
						aria-valuetext={`${carrierHz} hertz, ${carrierLabel}`}
						oninput={(e) => onCarrierHz(Number(e.currentTarget.value))}
					/>
					<div
						class="flex justify-between text-[11px] text-ink-400 tabular-nums"
						aria-hidden="true"
					>
						<span>{MIN_CARRIER_HZ} Hz</span>
						<span>200 Hz optimal start</span>
						<span>{MAX_CARRIER_HZ} Hz</span>
					</div>
				</div>
			</div>
		</div>
	{/if}
</section>
