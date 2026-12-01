<script>
	import { fly } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import { authState } from '#lib/stores/auth.svelte.js';
	import { logout } from '#lib/api.js';
	import Avatar from '#lib/components/Avatar.svelte';

	/**
	 * The account kebab, in two dress codes:
	 * - `floating` (default): a square button floated over the page's upper
	 *   right corner, md+ only — pages render it inside a relative container,
	 *   replacing the desktop top bar it used to live in.
	 * - `navbar`: a plain icon button for the mobile top bar's right edge
	 *   (AppShell), where tight screens keep the kebab in its original spot.
	 * Hand-rolled like AppShell's gear menu rather than a Preline dropdown:
	 * profile pages mount it only after the profile fetch resolves, which is
	 * after the layout's per-navigation autoInit() has already run.
	 */

	/** @type {{ variant?: 'floating' | 'navbar' }} */
	let { variant = 'floating' } = $props();

	let open = $state(false);
	let root = $state(/** @type {HTMLDivElement | undefined} */ (undefined));

	async function handleLogout() {
		open = false;
		await logout();
		goto('/');
	}

	// Light-dismiss: any click outside the button + menu closes it.
	/** @param {MouseEvent} e */
	function handleDocumentClick(e) {
		if (open && !root?.contains(/** @type {Node} */ (e.target))) open = false;
	}
	/** @param {KeyboardEvent} e */
	function handleEscape(e) {
		if (e.key === 'Escape') open = false;
	}
</script>

<svelte:window onkeydown={handleEscape} />
<svelte:document onclick={handleDocumentClick} />

<!-- Floating: z-20 so it stacks above sibling overlays (verify-email
     banner, identity card — z-10) and the open menu isn't painted under
     them; hidden below md, where the navbar variant takes over. -->
<div
	bind:this={root}
	class={variant === 'floating' ? 'absolute top-4 right-4 z-20 hidden md:block' : 'relative'}
>
	<button
		type="button"
		onclick={() => (open = !open)}
		class={variant === 'floating'
			? `flex size-10 items-center justify-center rounded-lg border border-ink-700/60 shadow-lg shadow-black/30 backdrop-blur ${
					open
						? 'bg-ink-800 text-ink-100'
						: 'bg-ink-900/85 text-ink-300 hover:bg-ink-800 hover:text-ink-100'
				}`
			: `rounded-full p-2.5 ${open ? 'bg-ink-800 text-ink-100' : 'text-ink-200 hover:bg-ink-800'}`}
		aria-haspopup="menu"
		aria-expanded={open}
		aria-label="Account menu"
	>
		<svg viewBox="0 0 24 24" fill="currentColor" class="size-5" aria-hidden="true">
			<circle cx="12" cy="5.5" r="1.6" />
			<circle cx="12" cy="12" r="1.6" />
			<circle cx="12" cy="18.5" r="1.6" />
		</svg>
	</button>

	{#if open}
		<div
			transition:fly={{ y: -6, duration: 150 }}
			class="absolute top-full right-0 mt-2 w-56 rounded-xl border border-ink-700/60 bg-ink-900 p-1 shadow-xl shadow-black/40"
			role="menu"
			aria-orientation="vertical"
			aria-label="Account"
		>
			<div class="flex items-center gap-3 px-3 py-2">
				<Avatar
					name={authState.user?.name ?? '?'}
					avatarUrl={authState.user?.avatar_url ?? null}
					class="size-9 text-sm"
				/>
				<div class="min-w-0">
					<p class="truncate text-sm font-medium text-ink-100">{authState.user?.name}</p>
					<p class="truncate text-xs text-ink-500">{authState.user?.email}</p>
				</div>
			</div>
			<div class="my-1 border-t border-ink-800" role="separator"></div>
			<button
				onclick={handleLogout}
				class="flex w-full items-center rounded-lg px-3 py-2 text-left text-sm text-red-400 hover:bg-red-500/10"
				role="menuitem"
			>
				Log out
			</button>
		</div>
	{/if}
</div>
