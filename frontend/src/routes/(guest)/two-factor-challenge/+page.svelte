<script>
	import { asApiError, twoFactorChallenge } from '#lib/api.js';
	import { authState } from '#lib/stores/auth.svelte.js';
	import { goto } from '$app/navigation';

	const challenge = authState.pendingTwoFactorChallenge;

	let code = $state('');
	let recoveryCode = $state('');
	let useRecovery = $state(false);
	let error = $state('');
	let submitting = $state(false);

	/** @param {SubmitEvent} e */
	async function handleSubmit(e) {
		e.preventDefault();
		error = '';
		submitting = true;
		try {
			await twoFactorChallenge({
				code: useRecovery ? null : code,
				recoveryCode: useRecovery ? recoveryCode : null,
				challenge
			});
			goto('/');
		} catch (err) {
			const e = asApiError(err);
			error = e.message;
		} finally {
			submitting = false;
		}
	}
</script>

<svelte:head>
	<title>Two-factor authentication · neuron.red</title>
</svelte:head>

<div class="flex min-h-svh flex-col items-center justify-center px-4 py-10">
	<h1 class="mb-2 font-brand text-2xl font-semibold tracking-[-0.02em] text-balance text-ink-100">
		Two-factor authentication
	</h1>
	<p class="mb-6 text-sm text-ink-400">
		{useRecovery
			? 'Enter one of your recovery codes.'
			: 'Enter the code from your authenticator app.'}
	</p>

	<div
		class="w-full max-w-md rounded-2xl border border-ink-700/60 bg-ink-900 p-6 shadow-xl shadow-black/20 sm:p-8"
	>
		<form onsubmit={handleSubmit} class="space-y-4">
			{#if useRecovery}
				<input
					type="text"
					autocomplete="off"
					bind:value={recoveryCode}
					placeholder="Recovery code"
					class="block w-full rounded-lg border-ink-700 bg-field px-3 py-2 text-center font-mono text-ink-100 placeholder:text-ink-500 focus:border-lynx-500 focus:ring-lynx-500/40"
				/>
			{:else}
				<input
					type="text"
					inputmode="numeric"
					autocomplete="one-time-code"
					bind:value={code}
					placeholder="123456"
					class="block w-full rounded-lg border-ink-700 bg-field px-3 py-2.5 text-center font-mono text-lg tracking-[0.4em] text-ink-100 placeholder:text-ink-500 focus:border-lynx-500 focus:ring-lynx-500/40"
				/>
			{/if}

			{#if error}<p class="text-sm text-red-400" role="alert">{error}</p>{/if}

			<button
				type="submit"
				disabled={submitting}
				class="w-full rounded-lg bg-lynx-500 px-4 py-2.5 font-semibold text-on-accent hover:bg-lynx-400 disabled:opacity-50"
			>
				{submitting ? 'Verifying…' : 'Verify'}
			</button>
		</form>

		<button
			onclick={() => (useRecovery = !useRecovery)}
			class="mt-4 w-full text-center text-sm font-medium text-link hover:text-link-hover hover:underline"
		>
			{useRecovery ? 'Use an authenticator code instead' : 'Use a recovery code instead'}
		</button>
	</div>
</div>
