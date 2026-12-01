<script>
	/**
	 * The user's avatar: their photo when one is set, otherwise the
	 * initials pill. Callers size it via `class` (e.g. "size-7 text-xs");
	 * both variants stay perfectly swappable so nothing jumps when a
	 * photo appears or goes away.
	 */

	/** @type {{ name: string, avatarUrl?: string | null, class?: string }} */
	let { name, avatarUrl = null, class: className = '' } = $props();

	let initial = $derived((name ?? '?').trim().charAt(0).toUpperCase() || '?');
</script>

{#if avatarUrl}
	<img src={avatarUrl} alt="" class={`shrink-0 rounded-full object-cover ${className}`} />
{:else}
	<span
		class={`flex shrink-0 items-center justify-center rounded-full bg-lynx-500/15 font-semibold text-lynx-300 ${className}`}
		aria-hidden="true"
	>
		{initial}
	</span>
{/if}
