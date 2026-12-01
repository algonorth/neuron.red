<script>
	import { Capacitor } from '@capacitor/core';
	import { asApiError, login } from '#lib/api.js';
	import { authState } from '#lib/stores/auth.svelte.js';
	import { goto } from '$app/navigation';

	let email = $state('');
	let password = $state('');
	let remember = $state(false);
	let error = $state('');
	let submitting = $state(false);

	/** @param {SubmitEvent} e */
	async function handleLogin(e) {
		e.preventDefault();
		error = '';
		submitting = true;
		try {
			const result = await login(email, password, remember);
			if (result.twoFactor) {
				authState.pendingTwoFactorChallenge = result.challenge ?? null;
				goto('/two-factor-challenge');
			} else {
				goto('/');
			}
		} catch (err) {
			const e = asApiError(err);
			error = e.message;
		} finally {
			submitting = false;
		}
	}
</script>

<svelte:head>
	<title>Log in · neuron.red</title>
</svelte:head>

<div class="flex min-h-svh flex-col items-center justify-center px-4 py-10">
	<a href="/" class="mb-6 text-xs font-medium text-ink-400 transition-colors hover:text-ink-200">
		&larr; Back to neuron.red
	</a>

	<svg viewBox="0 0 24 24" class="mb-4 size-9 text-lynx-500" aria-hidden="true">
		<path
			d="M12 3l7.79 4.5v9L12 21l-7.79-4.5v-9L12 3Z"
			fill="none"
			stroke="currentColor"
			stroke-width="1.6"
			stroke-linejoin="round"
		/>
		<circle cx="12" cy="12" r="2.6" fill="currentColor" />
	</svg>

	<h1 class="mb-6 text-2xl font-semibold tracking-tight text-ink-100">Log in</h1>

	<div
		class="w-full max-w-md rounded-2xl border border-ink-700/60 bg-ink-900 p-6 shadow-xl shadow-black/20 sm:p-8"
	>
		{#if authState.notice}
			<p
				class="mb-4 rounded-lg border border-lynx-500/40 bg-lynx-500/10 p-3 text-sm text-lynx-300"
				role="status"
			>
				{authState.notice}
			</p>
		{/if}

		<form onsubmit={handleLogin} class="space-y-4">
			<div>
				<label for="email" class="mb-1.5 block text-sm font-medium text-ink-200">Email</label>
				<input
					id="email"
					type="email"
					autocomplete="email"
					bind:value={email}
					class="block w-full rounded-lg border-ink-700 bg-field px-3 py-2 text-ink-100 placeholder:text-ink-500 focus:border-lynx-500 focus:ring-lynx-500/40"
				/>
			</div>

			<div>
				<label for="password" class="mb-1.5 block text-sm font-medium text-ink-200">
					Password
				</label>
				<input
					id="password"
					type="password"
					autocomplete="current-password"
					bind:value={password}
					class="block w-full rounded-lg border-ink-700 bg-field px-3 py-2 text-ink-100 placeholder:text-ink-500 focus:border-lynx-500 focus:ring-lynx-500/40"
				/>
			</div>

			{#if !Capacitor.isNativePlatform()}
				<label class="flex items-center gap-2 text-sm text-ink-300">
					<input
						type="checkbox"
						bind:checked={remember}
						class="rounded border-ink-700 bg-field text-lynx-500 focus:ring-lynx-500/40"
					/>
					Stay signed in
				</label>
			{/if}

			{#if error}<p class="text-sm text-red-400" role="alert">{error}</p>{/if}

			<button
				type="submit"
				disabled={submitting}
				class="w-full rounded-lg bg-lynx-500 px-4 py-2.5 font-semibold text-ink-950 hover:bg-lynx-400 disabled:opacity-50"
			>
				{submitting ? 'Logging in…' : 'Log in'}
			</button>
		</form>

		<p class="mt-4 text-center text-sm">
			<a
				href="/forgot-password"
				class="font-medium text-link hover:text-link-hover hover:underline"
			>
				Forgot your password?
			</a>
		</p>
	</div>

	<p class="mt-6 text-sm text-ink-400">
		Need an account?
		<a href="/register" class="font-medium text-link hover:text-link-hover hover:underline">
			Sign up
		</a>
	</p>
</div>
