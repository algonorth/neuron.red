<script>
	import { TIMER_OPTIONS, formatTimerLong } from '#lib/audio/presets.js';

	/**
	 * Everyday bedside controls: Volume, Brown noise, and Sleep timer chip.
	 *
	 * @typedef {{
	 *   volume: number,
	 *   noiseLevel: number,
	 *   timerMinutes: number,
	 *   onVolume: (v: number) => void,
	 *   onNoiseLevel: (v: number) => void,
	 *   onTimerMinutes: (mins: number) => void
	 * }} Props
	 */

	/** @type {Props} */
	let { volume, noiseLevel, timerMinutes, onVolume, onNoiseLevel, onTimerMinutes } = $props();

	let volumePct = $derived(Math.round(volume * 100));
	let noisePct = $derived(Math.round(noiseLevel * 100));
</script>

<section
	class="space-y-4 rounded-2xl border border-ink-800 bg-ink-900/75 p-4 shadow-lg shadow-black/10 sm:p-5 dark:shadow-black/25"
	aria-label="Mix and sleep timer"
>
	<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
		<div>
			<div class="flex items-baseline justify-between gap-2">
				<label for="master-volume" class="text-xs font-medium text-ink-200">Volume</label>
				<span class="text-xs text-ink-300 tabular-nums">{volumePct}%</span>
			</div>
			<input
				id="master-volume"
				type="range"
				class="sleep-slider"
				style:--fill={`${volumePct}%`}
				min="0"
				max="1"
				step="0.01"
				value={volume}
				aria-valuetext={`${volumePct}%`}
				oninput={(e) => onVolume(Number(e.currentTarget.value))}
			/>
		</div>

		<div>
			<div class="flex items-baseline justify-between gap-2">
				<label for="brown-noise" class="text-xs font-medium text-ink-200">Brown noise</label>
				<span class="text-xs text-ink-300 tabular-nums">
					{noiseLevel === 0 ? 'Off' : `${noisePct}%`}
				</span>
			</div>
			<input
				id="brown-noise"
				type="range"
				class="sleep-slider"
				style:--fill={`${noisePct}%`}
				min="0"
				max="1"
				step="0.01"
				value={noiseLevel}
				aria-valuetext={noiseLevel === 0 ? 'Off' : `${noisePct}%`}
				oninput={(e) => onNoiseLevel(Number(e.currentTarget.value))}
			/>
		</div>
	</div>

	<div class="flex flex-wrap items-center justify-between gap-3 border-t border-ink-800/80 pt-3.5">
		<div class="min-w-0">
			<label for="sleep-timer" class="block text-xs font-medium text-ink-200">Sleep timer</label>
			<p class="mt-0.5 text-[11px] text-ink-400">
				{timerMinutes === 0 ? 'Plays continuously' : 'Fades out over the last 30 s'}
			</p>
		</div>

		<div class="relative shrink-0">
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.6"
				class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-lynx-400"
				aria-hidden="true"
			>
				<path
					stroke-linecap="round"
					stroke-linejoin="round"
					d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
				/>
			</svg>
			<select
				id="sleep-timer"
				value={timerMinutes}
				onchange={(e) => onTimerMinutes(Number(e.currentTarget.value))}
				class="min-h-11 cursor-pointer appearance-none rounded-xl border border-ink-700/80 bg-ink-950/75 py-2 pr-9 pl-9 text-xs font-medium text-ink-100 tabular-nums transition-colors hover:border-ink-600 focus:border-lynx-500 focus:ring-1 focus:ring-lynx-500"
			>
				{#each TIMER_OPTIONS as mins (mins)}
					<option value={mins} class="bg-ink-900 text-ink-100">{formatTimerLong(mins)}</option>
				{/each}
			</select>
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.6"
				class="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-ink-400"
				aria-hidden="true"
			>
				<path stroke-linecap="round" stroke-linejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
			</svg>
		</div>
	</div>
</section>
