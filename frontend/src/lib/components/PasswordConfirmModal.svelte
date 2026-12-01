<script>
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

	let password = $state('');
	let error = $state('');
	let submitting = $state(false);

	function close() {
		const el = document.getElementById(id);
		if (el) window.HSOverlay?.close(el);
	}

	/** @param {SubmitEvent} e */
	async function handleSubmit(e) {
		e.preventDefault();
		error = '';
		submitting = true;
		try {
			await onConfirm(password);
			password = '';
			close();
		} catch (err) {
			const e = asApiError(err);
			error = e.message;
		} finally {
			submitting = false;
		}
	}
</script>

<button type="button" data-hs-overlay={`#${id}`} class={triggerClass}>
	{triggerLabel}
</button>

<div
	{id}
	class="hs-overlay pointer-events-none fixed start-0 top-0 z-80 hidden size-full overflow-x-hidden overflow-y-auto"
>
	<div
		class="m-3 mt-0 opacity-0 transition-all ease-out sm:mx-auto sm:w-full sm:max-w-md hs-overlay-open:mt-7 hs-overlay-open:opacity-100 hs-overlay-open:duration-500"
	>
		<div
			class="pointer-events-auto flex flex-col rounded-2xl border border-ink-700/60 bg-ink-900 shadow-2xl shadow-black/40"
		>
			<div class="flex items-center justify-between border-b border-ink-800 px-5 py-4">
				<h3 class="font-semibold tracking-tight text-ink-100">{title}</h3>
				<button
					type="button"
					class="flex size-8 items-center justify-center rounded-lg text-ink-400 hover:bg-ink-800 hover:text-ink-200"
					data-hs-overlay={`#${id}`}
					aria-label="Close"
				>
					&times;
				</button>
			</div>
			<form onsubmit={handleSubmit} class="space-y-4 p-5">
				{#if description}<p class="text-sm text-ink-400">{description}</p>{/if}
				<div>
					<label for={`${id}-password`} class="mb-1.5 block text-sm font-medium text-ink-200">
						Current password
					</label>
					<input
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
						data-hs-overlay={`#${id}`}
						class="rounded-lg border border-ink-700 px-4 py-2 text-sm font-medium text-ink-200 hover:bg-ink-800"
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
</div>
