<script>
	import { theme, setTheme } from '#lib/theme.svelte.js';

	/**
	 * Light / Dark / System as three preview tiles. Each tile draws a tiny
	 * app in its own theme's colors (fixed hex, not the live scale, so it
	 * previews that theme whatever is showing now). Native radios: arrow
	 * keys move between them, and choosing one applies it in place.
	 */

	/** Paper and Dusk, from app.css: page, sidebar/surface, line, ink, accent. */
	const PAPER = {
		page: '#f4f3ef',
		side: '#ffffff',
		line: '#dad9d5',
		ink: '#14171f',
		key: '#14171f'
	};
	const DUSK = {
		page: '#0a0e16',
		side: '#0e141f',
		line: '#24324a',
		ink: '#e9eef6',
		key: '#cf303a'
	};

	/** @type {{ onSelect?: (preference: import('#lib/theme.svelte.js').ThemePreference) => void }} */
	let { onSelect } = $props();

	/** @type {{ value: import('#lib/theme.svelte.js').ThemePreference, label: string }[]} */
	const options = [
		{ value: 'light', label: 'Light' },
		{ value: 'dark', label: 'Dark' },
		{ value: 'system', label: 'System' }
	];
</script>

{#snippet mini(/** @type {typeof PAPER} */ c)}
	<span class="flex size-full" style:background={c.page}>
		<span class="block w-1/4 border-r" style:background={c.side} style:border-color={c.line}></span>
		<span class="flex flex-1 flex-col gap-1.5 p-2.5">
			<span class="block h-1.5 w-3/5 rounded-full" style:background={c.ink}></span>
			<span class="block h-1 w-4/5 rounded-full opacity-40" style:background={c.ink}></span>
			<span class="block h-1 w-2/3 rounded-full opacity-40" style:background={c.ink}></span>
			<span class="mt-auto block h-2.5 w-1/3 rounded-sm" style:background={c.key}></span>
		</span>
	</span>
{/snippet}

<fieldset>
	<legend class="sr-only">Theme</legend>
	<div class="grid grid-cols-3 gap-3 sm:gap-4">
		{#each options as option (option.value)}
			{@const selected = theme.preference === option.value}
			<label class="group cursor-pointer">
				<input
					type="radio"
					name="theme"
					value={option.value}
					checked={selected}
					onchange={() => {
						setTheme(option.value);
						onSelect?.(option.value);
					}}
					class="peer sr-only"
				/>
				<span
					class={`block aspect-[4/3] overflow-hidden rounded-xl transition-shadow duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-lynx-500 ${
						selected ? 'ring-2 ring-lynx-500' : 'ring-1 ring-ink-700 group-hover:ring-ink-500'
					}`}
					aria-hidden="true"
				>
					{#if option.value === 'system'}
						<span class="relative block size-full">
							<span class="absolute inset-0">{@render mini(PAPER)}</span>
							<span class="absolute inset-0 [clip-path:polygon(100%_0,100%_100%,0_100%)]">
								{@render mini(DUSK)}
							</span>
						</span>
					{:else}
						{@render mini(option.value === 'light' ? PAPER : DUSK)}
					{/if}
				</span>
				<span
					class={`mt-2 block text-center text-sm font-medium ${
						selected ? 'text-ink-100' : 'text-ink-400 group-hover:text-ink-200'
					}`}
				>
					{option.label}
				</span>
			</label>
		{/each}
	</div>
</fieldset>
