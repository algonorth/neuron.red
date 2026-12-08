<script>
	import { asApiError, register } from '#lib/api.js';
	import { goto } from '$app/navigation';

	let name = $state('');
	let handle = $state('');
	let email = $state('');
	let password = $state('');
	let passwordConfirmation = $state('');
	let errors = $state(/** @type {Record<string, string[]>} */ ({}));
	let formError = $state('');
	let submitting = $state(false);

	/** @param {SubmitEvent} e */
	async function handleSubmit(e) {
		e.preventDefault();
		errors = {};
		formError = '';
		submitting = true;
		try {
			await register(name, handle, email, password, passwordConfirmation);
			goto('/');
		} catch (err) {
			const e = asApiError(err);
			errors = e.errors;
			if (!Object.keys(errors).length) formError = e.message;
		} finally {
			submitting = false;
		}
	}
</script>

<svelte:head>
	<title>Create account · neuron.red</title>
</svelte:head>

<div class="flex min-h-svh flex-col items-center justify-center px-4 py-10">
	<h1 class="mb-6 font-brand text-2xl font-semibold tracking-[-0.02em] text-balance text-ink-100">
		Create your account
	</h1>

	<div
		class="w-full max-w-md rounded-2xl border border-ink-700/60 bg-ink-900 p-6 shadow-xl shadow-black/20 sm:p-8"
	>
		<form onsubmit={handleSubmit} class="space-y-4">
			<div>
				<label for="name" class="mb-1.5 block text-sm font-medium text-ink-200">Name</label>
				<input
					id="name"
					type="text"
					autocomplete="name"
					bind:value={name}
					class="block w-full rounded-lg border-ink-700 bg-field px-3 py-2 text-ink-100 placeholder:text-ink-500 focus:border-lynx-500 focus:ring-lynx-500/40"
				/>
				{#if errors.name}<p class="mt-1 text-sm text-red-400" role="alert">{errors.name[0]}</p>{/if}
			</div>

			<div>
				<label for="handle" class="mb-1.5 block text-sm font-medium text-ink-200">Handle</label>
				<div class="relative">
					<span
						class="pointer-events-none absolute inset-y-0 left-3 flex items-center text-ink-500"
						aria-hidden="true"
					>
						@
					</span>
					<input
						id="handle"
						type="text"
						autocapitalize="none"
						autocorrect="off"
						spellcheck="false"
						bind:value={handle}
						class="block w-full rounded-lg border-ink-700 bg-field py-2 pr-3 pl-8 text-ink-100 placeholder:text-ink-500 focus:border-lynx-500 focus:ring-lynx-500/40"
					/>
				</div>
				<p class="mt-1 text-xs text-ink-500">
					Your profile will live at /@handle. Letters, numbers, - and _.
				</p>
				{#if errors.handle}<p class="mt-1 text-sm text-red-400" role="alert">
						{errors.handle[0]}
					</p>{/if}
			</div>

			<div>
				<label for="email" class="mb-1.5 block text-sm font-medium text-ink-200">Email</label>
				<input
					id="email"
					type="email"
					autocomplete="email"
					bind:value={email}
					class="block w-full rounded-lg border-ink-700 bg-field px-3 py-2 text-ink-100 placeholder:text-ink-500 focus:border-lynx-500 focus:ring-lynx-500/40"
				/>
				{#if errors.email}<p class="mt-1 text-sm text-red-400" role="alert">
						{errors.email[0]}
					</p>{/if}
			</div>

			<div>
				<label for="password" class="mb-1.5 block text-sm font-medium text-ink-200">Password</label>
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

			{#if formError}<p class="text-sm text-red-400" role="alert">{formError}</p>{/if}

			<button
				type="submit"
				disabled={submitting}
				class="w-full rounded-lg bg-lynx-500 px-4 py-2.5 font-semibold text-on-accent hover:bg-lynx-400 disabled:opacity-50"
			>
				{submitting ? 'Creating account…' : 'Create account'}
			</button>
		</form>
	</div>

	<p class="mt-6 text-sm text-ink-400">
		Already have an account?
		<a href="/login" class="font-medium text-link hover:text-link-hover hover:underline">Log in</a>
	</p>
</div>
