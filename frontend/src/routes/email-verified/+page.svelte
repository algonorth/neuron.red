<script>
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { fetchCurrentUser } from '#lib/api.js';

	// Set by the backend's redirect when the signed link failed:
	// 'expired' (authentic but too old) or 'invalid' (bad/used link).
	// No param means the email really is verified.
	const error = page.url.searchParams.get('error');

	onMount(() => {
		// Refresh state so the verify banner clears when they go back.
		if (!error) fetchCurrentUser();
	});
</script>

<svelte:head>
	<title>{error ? 'Verification link problem' : 'Email verified'} · neuron.red</title>
</svelte:head>

<div class="flex min-h-svh items-center justify-center px-4 py-10">
	<div
		class="w-full max-w-md rounded-2xl border border-ink-700/60 bg-ink-900 p-8 text-center shadow-xl shadow-black/20"
	>
		{#if error === 'expired'}
			<div
				class="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-lynx-500/10"
			>
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="1.6"
					class="size-6 text-link"
					aria-hidden="true"
				>
					<path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6l3.5 2" />
					<circle cx="12" cy="12" r="8.25" />
				</svg>
			</div>
			<h1 class="font-brand text-xl font-semibold tracking-[-0.015em] text-balance text-ink-100">
				This link has expired
			</h1>
			<p class="mt-2 text-sm text-ink-400">
				Verification links only work for a little while. Log in and use the "Resend verification
				email" banner to get a fresh one.
			</p>
		{:else if error}
			<div class="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-red-500/10">
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="1.6"
					class="size-6 text-red-400"
					aria-hidden="true"
				>
					<path stroke-linecap="round" stroke-linejoin="round" d="M9 9l6 6m0-6-6 6" />
					<circle cx="12" cy="12" r="8.25" />
				</svg>
			</div>
			<h1 class="font-brand text-xl font-semibold tracking-[-0.015em] text-balance text-ink-100">
				This link isn't valid
			</h1>
			<p class="mt-2 text-sm text-ink-400">
				The verification link is broken or was already used. If your email still isn't verified, log
				in and request a new one.
			</p>
		{:else}
			<div
				class="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-emerald-500/10"
			>
				<svg
					viewBox="0 0 20 20"
					fill="currentColor"
					class="size-6 text-emerald-400"
					aria-hidden="true"
				>
					<path
						fill-rule="evenodd"
						d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
						clip-rule="evenodd"
					/>
				</svg>
			</div>
			<h1 class="font-brand text-xl font-semibold tracking-[-0.015em] text-balance text-ink-100">
				Email verified
			</h1>
			<p class="mt-2 text-sm text-ink-400">You can close this tab and return to the app.</p>
		{/if}
		<a
			href="/"
			class="mt-6 inline-block rounded-lg bg-lynx-500 px-4 py-2 text-sm font-semibold text-on-accent hover:bg-lynx-400"
		>
			Go to app
		</a>
	</div>
</div>
