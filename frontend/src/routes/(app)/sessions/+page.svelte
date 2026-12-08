<script>
	import { onMount } from 'svelte';
	import {
		asApiError,
		fetchSessions,
		revokeToken,
		revokeSession,
		logoutOtherSessions
	} from '#lib/api.js';
	import PasswordConfirmModal from '#lib/components/PasswordConfirmModal.svelte';

	/**
	 * @typedef {Object} Device A Sanctum personal access token row (native app login).
	 * @property {number} id
	 * @property {string} name
	 * @property {string | null} last_used_at
	 * @property {boolean} is_current
	 */

	/**
	 * @typedef {Object} BrowserSession A cookie session row from the sessions table.
	 * @property {string} id
	 * @property {string | null} ip_address
	 * @property {string | null} user_agent
	 * @property {string | number | null} last_active
	 * @property {boolean} is_current
	 */

	onMount(load);

	let devices = $state(/** @type {Device[]} */ ([]));
	let browserSessions = $state(/** @type {BrowserSession[]} */ ([]));
	let loading = $state(true);
	let error = $state('');
	// Inline two-step confirm: the row whose Revoke button was clicked flips
	// to "Confirm sign-out? / Cancel" in place — one confirming row at a time,
	// no window.confirm, no layout jump elsewhere.
	let confirming = $state(
		/** @type {{ kind: 'token' | 'session', id: number | string } | null} */ (null)
	);

	async function load() {
		error = '';
		loading = true;
		confirming = null;
		try {
			const data = await fetchSessions();
			devices = data.devices;
			browserSessions = data.browser_sessions;
		} catch (err) {
			const e = asApiError(err);
			error = e.message;
		} finally {
			loading = false;
		}
	}

	/** @param {number} id */
	async function handleRevokeToken(id) {
		try {
			await revokeToken(id);
			await load();
		} catch (err) {
			const e = asApiError(err);
			error = e.message;
			confirming = null;
		}
	}

	/** @param {string} id */
	async function handleRevokeSession(id) {
		try {
			await revokeSession(id);
			await load();
		} catch (err) {
			const e = asApiError(err);
			error = e.message;
			confirming = null;
		}
	}

	/** @param {string} password */
	async function handleLogoutOthers(password) {
		await logoutOtherSessions(password);
		await load();
	}

	/** @param {string | number | null | undefined} value */
	function formatDate(value) {
		return value ? new Date(value).toLocaleString() : 'Never';
	}
</script>

<svelte:head>
	<title>Active sessions · neuron.red</title>
</svelte:head>

<div class="mx-auto max-w-2xl px-4 pt-10 pb-20 sm:px-6">
	<header class="mb-8">
		<a href="/profile" class="text-sm font-medium text-link hover:text-link-hover hover:underline">
			&larr; Back to profile
		</a>

		<div class="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
			<div>
				<h1 class="font-brand text-2xl font-semibold tracking-[-0.02em] text-balance text-ink-100">
					Sessions &amp; devices
				</h1>
				<p class="mt-1 text-sm text-ink-400">Everywhere you're signed in right now.</p>
			</div>
			<PasswordConfirmModal
				id="logout-others-modal"
				title="Log out everywhere else?"
				description="Enter your password to sign out every other device and browser session."
				confirmLabel="Log out others"
				triggerLabel="Log out everywhere else"
				triggerClass="rounded-lg border border-ink-700 px-4 py-2 text-sm font-medium text-ink-200 hover:bg-ink-800"
				onConfirm={handleLogoutOthers}
			/>
		</div>
	</header>

	{#if error}<p class="mb-4 text-sm text-red-400" role="alert">{error}</p>{/if}

	<div class="space-y-6">
		<div class="rounded-2xl border border-ink-700/60 bg-ink-900 p-5 sm:p-6">
			<h2 class="mb-4 font-semibold text-ink-100">Devices</h2>
			{#if loading}
				<p class="text-sm text-ink-400">Loading…</p>
			{:else if devices.length === 0}
				<p class="text-sm text-ink-400">No mobile devices signed in.</p>
			{:else}
				<ul class="space-y-3">
					{#each devices as device (device.id)}
						<li
							class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink-800 bg-ink-950/50 px-4 py-3"
						>
							<div class="min-w-0">
								<p class="text-sm text-ink-100">
									{device.name}
									{#if device.is_current}<span
											class="ml-2 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-400"
										>
											This device
										</span>{/if}
								</p>
								<p class="mt-0.5 text-xs text-ink-500">
									Last used {formatDate(device.last_used_at)}
								</p>
							</div>
							{#if !device.is_current}
								{#if confirming?.kind === 'token' && confirming.id === device.id}
									<div class="flex items-center gap-2">
										<button
											onclick={() => handleRevokeToken(device.id)}
											class="rounded-lg bg-red-500/90 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-500"
										>
											Confirm sign-out?
										</button>
										<button
											onclick={() => (confirming = null)}
											class="rounded-lg border border-ink-700 px-3 py-1.5 text-sm font-medium text-ink-200 hover:bg-ink-800"
										>
											Cancel
										</button>
									</div>
								{:else}
									<button
										onclick={() => (confirming = { kind: 'token', id: device.id })}
										class="rounded-lg border border-red-500/40 px-3 py-1.5 text-sm font-medium text-red-400 hover:bg-red-500/10"
									>
										Sign out
									</button>
								{/if}
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</div>

		<div class="rounded-2xl border border-ink-700/60 bg-ink-900 p-5 sm:p-6">
			<h2 class="mb-4 font-semibold text-ink-100">Browser sessions</h2>
			{#if loading}
				<p class="text-sm text-ink-400">Loading…</p>
			{:else if browserSessions.length === 0}
				<p class="text-sm text-ink-400">No browser sessions found.</p>
			{:else}
				<ul class="space-y-3">
					{#each browserSessions as session (session.id)}
						<li
							class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink-800 bg-ink-950/50 px-4 py-3"
						>
							<div class="min-w-0">
								<p class="text-sm text-ink-100">
									{session.ip_address ?? 'Unknown IP'}
									{#if session.is_current}<span
											class="ml-2 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-400"
										>
											This session
										</span>{/if}
								</p>
								<p class="mt-0.5 max-w-md truncate text-xs text-ink-500">
									{session.user_agent ?? 'Unknown device'}
								</p>
								<p class="text-xs text-ink-500">Last active {formatDate(session.last_active)}</p>
							</div>
							{#if !session.is_current}
								{#if confirming?.kind === 'session' && confirming.id === session.id}
									<div class="flex items-center gap-2">
										<button
											onclick={() => handleRevokeSession(session.id)}
											class="rounded-lg bg-red-500/90 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-500"
										>
											Confirm sign-out?
										</button>
										<button
											onclick={() => (confirming = null)}
											class="rounded-lg border border-ink-700 px-3 py-1.5 text-sm font-medium text-ink-200 hover:bg-ink-800"
										>
											Cancel
										</button>
									</div>
								{:else}
									<button
										onclick={() => (confirming = { kind: 'session', id: session.id })}
										class="rounded-lg border border-red-500/40 px-3 py-1.5 text-sm font-medium text-red-400 hover:bg-red-500/10"
									>
										Sign out
									</button>
								{/if}
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	</div>
</div>
