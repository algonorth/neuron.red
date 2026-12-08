<script>
	import { asApiError, forgotPassword } from '#lib/api.js';

	let email = $state('');
	let message = $state('');
	let error = $state('');
	let submitting = $state(false);

	/** @param {SubmitEvent} e */
	async function handleSubmit(e) {
		e.preventDefault();
		message = '';
		error = '';
		submitting = true;
		try {
			const data = await forgotPassword(email);
			message = data.message;
		} catch (err) {
			const e = asApiError(err);
			error = e.message;
		} finally {
			submitting = false;
		}
	}
</script>

<svelte:head>
	<title>Forgot password · neuron.red</title>
</svelte:head>

<div class="flex min-h-svh flex-col items-center justify-center px-4 py-10">
	<h1 class="mb-2 font-brand text-2xl font-semibold tracking-[-0.02em] text-balance text-ink-100">
		Forgot password
	</h1>
	<p class="mb-6 text-sm text-ink-400">Enter your email and we'll send you a reset link.</p>

	<div
		class="w-full max-w-md rounded-2xl border border-ink-700/60 bg-ink-900 p-6 shadow-xl shadow-black/20 sm:p-8"
	>
		<form onsubmit={handleSubmit} class="space-y-4">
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

			{#if message}<p class="text-sm text-emerald-400" role="status">{message}</p>{/if}
			{#if error}<p class="text-sm text-red-400" role="alert">{error}</p>{/if}

			<button
				type="submit"
				disabled={submitting}
				class="w-full rounded-lg bg-lynx-500 px-4 py-2.5 font-semibold text-on-accent hover:bg-lynx-400 disabled:opacity-50"
			>
				{submitting ? 'Sending…' : 'Send reset link'}
			</button>
		</form>
	</div>

	<p class="mt-6 text-sm text-ink-400">
		<a href="/login" class="font-medium text-link hover:text-link-hover hover:underline">
			&larr; Back to login
		</a>
	</p>
</div>
