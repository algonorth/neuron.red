<script>
	import { fly } from 'svelte/transition';
	import { formatRemaining, getBandForHz } from '#lib/audio/presets.js';

	/**
	 * Sticky mobile playback bar shown when the hero orb scrolls out of view.
	 * Calls `onToggle` synchronously on click to preserve iOS/Safari AudioContext unlock.
	 *
	 * @typedef {{
	 *   playing: boolean,
	 *   beatHz: number,
	 *   mode: 'binaural' | 'isochronic',
	 *   timerMinutes: number,
	 *   remainingSec: number,
	 *   fadingOut: boolean,
	 *   onToggle: () => void
	 * }} Props
	 */

	/** @type {Props} */
	let { playing, beatHz, mode, timerMinutes, remainingSec, fadingOut, onToggle } = $props();

	let band = $derived(getBandForHz(beatHz));
	let timerText = $derived(timerMinutes > 0 && playing ? formatRemaining(remainingSec) : null);
</script>

<div
	transition:fly={{ y: 16, duration: 200 }}
	class="fixed inset-x-0 bottom-0 z-30 border-t border-ink-800 bg-ink-900/95 px-4 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+0.625rem)] shadow-2xl shadow-black/40 backdrop-blur lg:hidden"
	role="region"
	aria-label="Now playing controls"
>
	<div class="mx-auto flex max-w-2xl items-center justify-between gap-3">
		<div class="min-w-0">
			<p class="truncate text-sm font-medium text-ink-100 tabular-nums">
				<span class="text-lynx-400">{band.symbol}</span>
				{beatHz < 0.5 ? 'Sub-Delta' : band.name} · {beatHz.toFixed(1)} Hz
			</p>
			<p class="truncate text-[11px] text-ink-400 tabular-nums">
				{mode === 'binaural' ? 'Binaural · Headphones' : 'Isochronic · Speakers'}
				{#if timerText}
					<span class="mx-1 text-ink-500">·</span>
					<span>{fadingOut ? 'Fading…' : `${timerText} left`}</span>
				{/if}
			</p>
		</div>

		<button
			type="button"
			onclick={onToggle}
			aria-label={playing ? 'Pause sleep waves' : 'Play sleep waves'}
			class={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
				playing
					? 'border border-ink-700 bg-ink-950/80 text-ink-100 hover:border-lynx-500/50 hover:text-lynx-300'
					: 'bg-lynx-500 text-on-accent hover:bg-lynx-400'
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
				<span>{fadingOut ? 'Fading…' : 'Pause'}</span>
			{:else}
				<svg viewBox="0 0 24 24" fill="currentColor" class="size-3.5" aria-hidden="true">
					<path
						d="M8 5.14v13.72a1 1 0 0 0 1.53.85l10.67-6.86a1 1 0 0 0 0-1.7L9.53 4.29A1 1 0 0 0 8 5.14Z"
					/>
				</svg>
				<span>Begin</span>
			{/if}
		</button>
	</div>
</div>
