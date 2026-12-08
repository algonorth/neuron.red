<script>
	import { page } from '$app/state';
	import { asApiError, fetchProfile } from '#lib/api.js';
	import AccountMenu from '#lib/components/AccountMenu.svelte';
	import Avatar from '#lib/components/Avatar.svelte';

	let profile = $state(
		/** @type {{ handle: string, name: string, joined_at: string, avatar_url: string | null } | null} */ (
			null
		)
	);
	/** @type {'loading' | 'ready' | 'notfound' | 'error'} */
	let status = $state('loading');
	let errorMessage = $state('');

	// The route param includes the literal @ (see src/params/handle.js).
	const handle = $derived((page.params.handle ?? '').slice(1));

	// Re-runs when navigating straight from /@a to /@b (same component
	// instance); the cleanup flag drops slow responses for old handles.
	$effect(() => {
		const current = handle;
		let stale = false;
		status = 'loading';
		profile = null;
		fetchProfile(current)
			.then((p) => {
				if (stale) return;
				profile = p;
				status = 'ready';
			})
			.catch((err) => {
				if (stale) return;
				const e = asApiError(err);
				status = e.status === 404 ? 'notfound' : 'error';
				errorMessage = e.message;
			});
		return () => (stale = true);
	});

	const joined = $derived(
		profile?.joined_at
			? new Date(profile.joined_at).toLocaleDateString(undefined, {
					month: 'long',
					year: 'numeric'
				})
			: ''
	);
</script>

<svelte:head>
	<title>@{handle} · neuron.red</title>
</svelte:head>

{#if status === 'ready' && profile}
	<div class="relative flex h-full items-center justify-center px-4">
		<AccountMenu />
		<div
			class="w-full max-w-sm rounded-2xl border border-ink-700/60 bg-ink-900 p-6 shadow-xl shadow-black/20"
		>
			<div class="flex items-center gap-4">
				<Avatar name={profile.name} avatarUrl={profile.avatar_url} class="size-16 text-xl" />
				<div class="min-w-0">
					<h1 class="truncate font-brand text-lg font-semibold tracking-[-0.015em] text-ink-100">
						{profile.name}
					</h1>
					<p class="truncate text-sm text-link">@{profile.handle}</p>
				</div>
			</div>
			{#if joined}
				<p class="mt-4 text-sm text-ink-400">Joined {joined}</p>
			{/if}
		</div>
	</div>
{:else if status === 'loading'}
	<div class="flex h-full items-center justify-center">
		<p class="text-sm text-ink-500" role="status">Finding @{handle}…</p>
	</div>
{:else if status === 'notfound'}
	<div class="flex h-full flex-col items-center justify-center px-4 text-center">
		<p class="text-lg font-semibold text-ink-100">No one here is called @{handle}</p>
		<p class="mt-1 text-sm text-ink-400">The handle may have changed, or never existed.</p>
		<a href="/" class="mt-4 text-sm font-medium text-link hover:text-link-hover hover:underline">
			Back home
		</a>
	</div>
{:else}
	<div class="flex h-full items-center justify-center px-4">
		<p class="text-sm text-red-400" role="alert">{errorMessage || 'Something went wrong.'}</p>
	</div>
{/if}
