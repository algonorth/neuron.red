<script>
	import { page } from '$app/state';
	import { authState } from '#lib/stores/auth.svelte.js';
</script>

<svelte:head>
	<title>{page.status === 404 ? 'Page not found' : 'Something went wrong'} · neuron.red</title>
</svelte:head>

<!-- Renders inside AppShell's <main> (definite height → h-full) when logged
     in, or as a bare guest page (no height context → min-h-svh) otherwise. -->
<div
	class={`flex ${authState.user ? 'h-full' : 'min-h-svh'} flex-col items-center justify-center px-4 py-10`}
>
	<div
		class="w-full max-w-md rounded-2xl border border-ink-700/60 bg-ink-900 p-8 text-center shadow-xl shadow-black/20"
	>
		<p class="text-sm font-medium text-link">{page.status}</p>
		{#if page.status === 404}
			<h1
				class="mt-2 font-brand text-xl font-semibold tracking-[-0.015em] text-balance text-ink-100"
			>
				Page not found
			</h1>
			<p class="mt-2 text-sm text-ink-400">
				The page you're looking for doesn't exist or has moved.
			</p>
		{:else}
			<h1
				class="mt-2 font-brand text-xl font-semibold tracking-[-0.015em] text-balance text-ink-100"
			>
				Something went wrong
			</h1>
			<p class="mt-2 text-sm text-ink-400">
				{page.error?.message || 'An unexpected error occurred.'}
			</p>
		{/if}
		<a
			href="/"
			class="mt-6 inline-block rounded-lg bg-lynx-500 px-4 py-2 text-sm font-semibold text-on-accent hover:bg-lynx-400"
		>
			Back home
		</a>
	</div>
</div>
