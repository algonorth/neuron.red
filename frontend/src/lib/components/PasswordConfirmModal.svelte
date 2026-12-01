<script>
	import { tick } from 'svelte';
	import { fade, fly } from 'svelte/transition';
	import { asApiError } from '#lib/api.js';

	/**
	 * @type {{
	 * 	id: string,
	 * 	title: string,
	 * 	description?: string,
	 * 	confirmLabel?: string,
	 * 	triggerLabel: string,
	 * 	triggerClass?: string,
	 * 	danger?: boolean,
	 * 	onConfirm: (password: string) => Promise<unknown>
	 * }}
	 */
	let {
		id,
		title,
		description = '',
		confirmLabel = 'Confirm',
		triggerLabel,
		triggerClass = 'rounded-lg border border-ink-700 px-4 py-2 text-sm font-medium text-ink-200 hover:bg-ink-800',
		danger = false,
		onConfirm
	} = $props();

	let open = $state(false);
	let password = $state('');
	let error = $state('');
	let submitting = $state(false);
	let triggerBtn = $state(/** @type {HTMLButtonElement | undefined} */ (undefined));
	let passwordInput = $state(/** @type {HTMLInputElement | undefined} */ (undefined));

	async function openModal() {
		error = '';
		password = '';
		open = true;
		await tick();
		passwordInput?.focus();
	}

	function close() {
		if (submitting) return;
		open = false;
		password = '';
		error = '';
		triggerBtn?.focus();
	}

	/** @param {KeyboardEvent} e */
	function handleKeydown(e) {
		if (e.key === 'Escape' && open) close();
	}

	/** @param {SubmitEvent} e */
	async function handleSubmit(e) {
		e.preventDefault();
		error = '';
		submitting = true;
		try {
			await onConfirm(password);
			open = false;
			password = '';
			triggerBtn?.focus();
		} catch (err) {
			const e = asApiError(err);
			error = e.message;
		} finally {
			submitting = false;
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<button
	bind:this={triggerBtn}
	type="button"
	onclick={openModal}
	aria-haspopup="dialog"
	aria-expanded={open}
	aria-controls={id}
	class={triggerClass}
>
	{triggerLabel}
</button>

{#if open}
	<div
		{id}
		role="dialog"
		aria-modal="true"
		aria-labelledby={`${id}-title`}
		aria-describedby={description ? `${id}-description` : undefined}
		class="fixed inset-0 z-80 flex items-start justify-center overflow-y-auto p-3 pt-7 sm:p-6 sm:pt-14"
	>
		<div
			transition:fade={{ duration: 150 }}
			class="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
			onclick={close}
			aria-hidden="true"
		></div>

		<div
			transition:fly={{ y: -12, duration: 180 }}
			class="relative z-10 flex w-full max-w-md flex-col rounded-2xl border border-ink-700/60 bg-ink-900 shadow-2xl shadow-black/40"
		>
			<div class="flex items-center justify-between border-b border-ink-800 px-5 py-4">
				<h3 id={`${id}-title`} class="font-semibold tracking-tight text-ink-100">{title}</h3>
				<button
					type="button"
					onclick={close}
					disabled={submitting}
					class="flex size-8 items-center justify-center rounded-lg text-ink-400 hover:bg-ink-800 hover:text-ink-200 disabled:opacity-50"
					aria-label="Close"
				>
					&times;
				</button>
			</div>
			<form onsubmit={handleSubmit} class="space-y-4 p-5">
				{#if description}
					<p id={`${id}-description`} class="text-sm text-ink-400">{description}</p>
				{/if}
				<div>
					<label for={`${id}-password`} class="mb-1.5 block text-sm font-medium text-ink-200">
						Current password
					</label>
					<input
						bind:this={passwordInput}
						id={`${id}-password`}
						type="password"
						autocomplete="current-password"
						bind:value={password}
						required
						class="block w-full rounded-lg border-ink-700 bg-field px-3 py-2 text-ink-100 placeholder:text-ink-500 focus:border-lynx-500 focus:ring-lynx-500/40"
					/>
				</div>
				{#if error}<p class="text-sm text-red-400" role="alert">{error}</p>{/if}
				<div class="flex justify-end gap-2 pt-1">
					<button
						type="button"
						onclick={close}
						disabled={submitting}
						class="rounded-lg border border-ink-700 px-4 py-2 text-sm font-medium text-ink-200 hover:bg-ink-800 disabled:opacity-50"
					>
						Cancel
					</button>
					<button
						type="submit"
						disabled={submitting}
						class={`rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50 ${
							danger
								? 'bg-red-600 text-white hover:bg-red-500'
								: 'bg-lynx-500 text-on-accent hover:bg-lynx-400'
						}`}
					>
						{submitting ? 'Working…' : confirmLabel}
					</button>
				</div>
			</form>
		</div>
	</div>
{/if}
