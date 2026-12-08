<script>
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { asApiError, resetPassword } from '#lib/api.js';
	import { goto, replaceState } from '$app/navigation';

	let password = $state('');
	let passwordConfirmation = $state('');
	let message = $state('');
	let errors = $state(/** @type {Record<string, string[]>} */ ({}));
	let submitting = $state(false);

	const token = page.url.searchParams.get('token') ?? '';
	const email = page.url.searchParams.get('email') ?? '';

	// Strip the reset token and email from the URL bar / browser history once
	// captured in memory so they cannot leak via screenshots or navigation history.
	onMount(() => {
		if (page.url.search) {
			replaceState('/reset-password', {});
		}
	});

	/** @param {SubmitEvent} e */
	async function handleSubmit(e) {
		e.preventDefault();
		errors = {};
		message = '';
		submitting = true;
		try {
			const data = await resetPassword({
				token,
				email,
				password,
				password_confirmation: passwordConfirmation
			});
			message = data.message + ' Redirecting to login…';
			setTimeout(() => goto('/login'), 1500);
		} catch (err) {
			const e = asApiError(err);
			errors = e.errors;
			if (!Object.keys(errors).length) message = e.message;
		} finally {
			submitting = false;
		}
	}
</script>

<svelte:head>
	<title>Reset password · neuron.red</title>
</svelte:head>

<div class="flex min-h-svh flex-col items-center justify-center px-4 py-10">
	<h1 class="mb-6 font-brand text-2xl font-semibold tracking-[-0.02em] text-balance text-ink-100">
		Reset password
	</h1>

	<div
		class="w-full max-w-md rounded-2xl border border-ink-700/60 bg-ink-900 p-6 shadow-xl shadow-black/20 sm:p-8"
	>
		<form onsubmit={handleSubmit} class="space-y-4">
			<div>
				<label for="password" class="mb-1.5 block text-sm font-medium text-ink-200">
					New password
				</label>
				<input
					id="password"
					type="password"
					autocomplete="new-password"
					bind:value={password}
					class="block w-full rounded-lg border-ink-700 bg-field px-3 py-2 text-ink-100 placeholder:text-ink-500 focus:border-lynx-500 focus:ring-lynx-500/40"
				/>
				{#if errors.password}<p class="mt-1 text-sm text-red-400" role="alert">
						{errors.password[0]}
					</p>{/if}
			</div>

			<div>
				<label for="password_confirmation" class="mb-1.5 block text-sm font-medium text-ink-200">
					Confirm password
				</label>
				<input
					id="password_confirmation"
					type="password"
					autocomplete="new-password"
					bind:value={passwordConfirmation}
					class="block w-full rounded-lg border-ink-700 bg-field px-3 py-2 text-ink-100 placeholder:text-ink-500 focus:border-lynx-500 focus:ring-lynx-500/40"
				/>
			</div>

			{#if message}<p class="text-sm text-emerald-400" role="status">{message}</p>{/if}

			<button
				type="submit"
				disabled={submitting}
				class="w-full rounded-lg bg-lynx-500 px-4 py-2.5 font-semibold text-on-accent hover:bg-lynx-400 disabled:opacity-50"
			>
				{submitting ? 'Resetting…' : 'Reset password'}
			</button>
		</form>
	</div>
</div>
