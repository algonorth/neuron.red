<script>
	import { fade } from 'svelte/transition';
	import { WAVE_PRESETS, getBandById } from '#lib/audio/presets.js';

	/**
	 * Primary session picker using native radio inputs so arrow keys and
	 * screen-reader radio-group semantics work out of the box.
	 *
	 * @typedef {{
	 *   activePresetId: string | null,
	 *   onSelectPreset: (id: string) => void
	 * }} Props
	 */

	/** @type {Props} */
	let { activePresetId, onSelectPreset } = $props();

	let activePreset = $derived(WAVE_PRESETS.find((p) => p.id === activePresetId) ?? null);
</script>

<section aria-labelledby="sessions-heading">
	<div class="mb-2.5 flex items-baseline justify-between gap-2 px-0.5">
		<h2 id="sessions-heading" class="text-xs font-medium tracking-wider text-ink-400 uppercase">
			Sessions
		</h2>
		{#if !activePreset}
			<span class="text-[11px] font-medium text-lynx-300">Custom tuning</span>
		{/if}
	</div>

	<fieldset>
		<legend class="sr-only">Sleep wave sessions</legend>
		<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
			{#each WAVE_PRESETS as preset (preset.id)}
				{@const isCurrent = activePresetId === preset.id}
				{@const band = getBandById(preset.band)}
				<label class="group block cursor-pointer">
					<input
						type="radio"
						name="sleep-session"
						value={preset.id}
						checked={isCurrent}
						onchange={() => onSelectPreset(preset.id)}
						class="peer sr-only"
					/>
					<span
						class={`flex min-h-[4.25rem] flex-col justify-between rounded-xl border px-3.5 py-3 text-left transition-all peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-lynx-500 ${
							isCurrent
								? 'border-lynx-500/65 bg-lynx-500/12 text-ink-100 ring-1 ring-lynx-500/30'
								: 'border-ink-800 bg-ink-900/65 text-ink-300 hover:border-ink-600 hover:bg-ink-900'
						}`}
					>
						<span class="flex w-full items-center justify-between gap-2">
							<span
								class={`truncate text-sm font-semibold ${
									isCurrent ? 'text-ink-100' : 'text-ink-200'
								}`}
							>
								{preset.name}
							</span>
							<span class="flex shrink-0 items-center gap-1.5 text-[11px] tabular-nums">
								<span
									class={`rounded-md px-1.5 py-0.5 font-medium ${
										isCurrent ? 'bg-lynx-500/20 text-lynx-300' : 'bg-ink-800/90 text-ink-400'
									}`}
								>
									{band.symbol}
									{band.name}
								</span>
								<span class={isCurrent ? 'font-medium text-lynx-200' : 'text-ink-400'}>
									{preset.beatHz.toFixed(1)} Hz
								</span>
							</span>
						</span>
						<span class="mt-1 line-clamp-1 text-xs text-ink-400">
							{preset.subtitle}
						</span>
					</span>
				</label>
			{/each}
		</div>
	</fieldset>

	{#if activePreset}
		<div
			class="mt-2.5 min-h-[2.75rem] rounded-xl border border-ink-800/80 bg-ink-900/50 px-3.5 py-2.5"
		>
			{#key activePreset.id}
				<p in:fade={{ duration: 180 }} class="text-xs leading-relaxed text-ink-300">
					<span class="font-medium text-lynx-300">When to use:</span>
					{activePreset.whenToUse}
				</p>
			{/key}
		</div>
	{/if}
</section>
