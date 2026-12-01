<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import { onMount, type Snippet } from 'svelte';
	import { fetchCurrentUser } from '#lib/api.js';
	import { authState } from '#lib/stores/auth.svelte.js';
	import AppShell from '#lib/components/AppShell.svelte';
	import { initNative } from '#lib/client/native.js';
	import { initTheme } from '#lib/theme.svelte.js';
	import { initNightShift } from '#lib/stores/sleep.svelte.js';

	let { children }: { children: Snippet } = $props();

	onMount(() => {
		// On prerendered routes (like /), +layout.js's load() ran at build time
		// without hitting the API; resolve auth state on the client if needed.
		if (!authState.loaded) {
			void fetchCurrentUser();
		}

		// Resolve the saved theme (app.html already applied it pre-paint)
		// and follow the OS while it's set to System.
		initTheme();
		initNightShift();

		// Status bar / splash / back button; no-op on the web.
		initNative();
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="relative min-h-svh">
	<!-- Faint warm dawn at the top of every page, Dusk/Red-Shift only. -->
	<div
		aria-hidden="true"
		class="pointer-events-none absolute inset-x-0 top-0 hidden h-80 dark:block"
		style="background: radial-gradient(70% 100% at 50% 0%, color-mix(in srgb, var(--color-lynx-500) 7%, transparent), transparent);"
	></div>

	{#if authState.user}
		<AppShell>{@render children()}</AppShell>
	{:else}
		<div class="relative">
			{@render children()}
		</div>
	{/if}
</div>
