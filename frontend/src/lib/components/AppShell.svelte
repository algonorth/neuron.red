<script>
	import { tick } from 'svelte';
	import { fly } from 'svelte/transition';
	import { page } from '$app/state';
	import { authState } from '#lib/stores/auth.svelte.js';
	import { logout } from '#lib/api.js';
	import { goto } from '$app/navigation';
	import AccountMenu from '#lib/components/AccountMenu.svelte';
	import Avatar from '#lib/components/Avatar.svelte';
	import VerifyEmailBanner from '#lib/components/VerifyEmailBanner.svelte';

	/** @type {{ children: import('svelte').Snippet }} */
	let { children } = $props();

	// Mobile: off-canvas drawer. Desktop (md+): expanded sidebar vs icon rail.
	let drawerOpen = $state(false);
	let collapsed = $state(false);
	let expandBtn = $state(/** @type {HTMLButtonElement | undefined} */ (undefined));
	let collapseBtn = $state(/** @type {HTMLButtonElement | undefined} */ (undefined));

	const mainNav = [
		{
			href: '/',
			label: 'Sleep Waves',
			paths: [
				'M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z'
			]
		}
	];

	// Bottom-left, Gemini style: profile (avatar + name) and a settings gear
	// that opens a pop-up menu. Expanded/mobile: the menu opens upward above
	// the gear; collapsed rail: it flies out to the right of the rail.
	let settingsOpen = $state(false);
	let settingsRoot = $state(/** @type {HTMLDivElement | undefined} */ (undefined));

	const settingsMenu = [
		{
			href: '/profile',
			label: 'Account settings',
			paths: [
				'M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z'
			]
		},
		{
			href: '/sessions',
			label: 'Active sessions',
			paths: [
				'M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25m18 0A2.25 2.25 0 0 0 18.75 3H5.25A2.25 2.25 0 0 0 3 5.25m18 0V12a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 12V5.25'
			]
		}
	];

	// The avatar row links to the user's public profile page (/@handle);
	// account settings live behind the gear menu.
	let profileHref = $derived(`/@${authState.user?.handle ?? ''}`);

	async function handleLogout() {
		settingsOpen = false;
		await logout();
		goto('/');
	}

	function openDrawer() {
		// The drawer always shows the expanded layout; clearing `collapsed`
		// keeps the two crossfade copies' inert flags truthful on mobile.
		collapsed = false;
		drawerOpen = true;
	}

	// Escape peels one layer at a time: menu first, then the drawer.
	/** @param {KeyboardEvent} e */
	function handleEscape(e) {
		if (e.key !== 'Escape') return;
		if (settingsOpen) settingsOpen = false;
		else drawerOpen = false;
	}

	// Light-dismiss for the settings menu: any click outside its anchor
	// area (gear buttons + menu live in `settingsRoot`) closes it.
	/** @param {MouseEvent} e */
	function handleDocumentClick(e) {
		if (settingsOpen && !settingsRoot?.contains(/** @type {Node} */ (e.target)))
			settingsOpen = false;
	}

	async function toggleSidebar() {
		settingsOpen = false;
		// On mobile the drawer is what's visible, so this closes it;
		// on desktop it toggles the icon rail.
		if (drawerOpen) {
			drawerOpen = false;
			return;
		}
		collapsed = !collapsed;
		// The clicked toggle just went inert (which drops focus), so hand
		// focus to its counterpart — keyboard users can toggle repeatedly
		// without being dumped back to <body>.
		await tick();
		(collapsed ? expandBtn : collapseBtn)?.focus({ preventScroll: true });
	}

	// Labels slide/fade in sync with the rail width so expand/collapse reads
	// as one continuous motion instead of text popping in and out.
	const labelAnim =
		'overflow-hidden transition-[max-width,margin,opacity] duration-300 ease-in-out';
</script>

{#snippet logoMark(/** @type {string} */ cls)}
	<!-- Same hexagon mark as the favicon (src/lib/assets/favicon.svg). -->
	<svg viewBox="0 0 24 24" class={cls} aria-hidden="true">
		<path
			d="M12 3l7.79 4.5v9L12 21l-7.79-4.5v-9L12 3Z"
			fill="none"
			stroke="currentColor"
			stroke-width="1.6"
			stroke-linejoin="round"
		/>
		<circle cx="12" cy="12" r="2.6" fill="currentColor" />
	</svg>
{/snippet}

{#snippet panelIcon()}
	<svg
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="1.6"
		class="size-5"
		aria-hidden="true"
	>
		<rect x="3.5" y="4.5" width="17" height="15" rx="3" />
		<path d="M9.5 4.5v15" />
	</svg>
{/snippet}

{#snippet gearIcon()}
	<svg
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="1.6"
		class="size-5 shrink-0"
		aria-hidden="true"
	>
		<path
			stroke-linecap="round"
			stroke-linejoin="round"
			d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.28Z"
		/>
		<path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
	</svg>
{/snippet}

{#snippet tooltip(/** @type {string} */ label, always = false)}
	{#if collapsed || always}
		<!-- Gemini-style hover label: light pill to the right of the icon,
		     shown instantly. Pure CSS (group-hover) — no init needed when the
		     rail toggles. `always` is for controls whose meaning isn't
		     readable from the expanded UI either (collapse toggle, gear). -->
		<span
			class="pointer-events-none absolute left-full top-1/2 z-10 ml-3 hidden -translate-y-1/2 whitespace-nowrap rounded-lg bg-ink-100 px-3 py-1.5 text-sm font-medium text-ink-900 opacity-0 shadow-lg shadow-black/30 group-hover:opacity-100 group-focus-visible:opacity-100 md:block"
			aria-hidden="true"
		>
			{label}
		</span>
	{/if}
{/snippet}

<svelte:window onkeydown={handleEscape} />
<svelte:document onclick={handleDocumentClick} />

<!-- h-dvh (not min-h): the shell is pinned to the viewport and <main> is
     the scroll container. This gives pages a definite height, so app-like
     pages can fill it exactly and scroll inner panels instead of growing
     the whole column. -->
<div class="flex h-dvh">
	<!-- Mobile drawer backdrop (Escape also closes) -->
	{#if drawerOpen}
		<div
			class="fixed inset-0 z-40 bg-black/60 md:hidden"
			onclick={() => (drawerOpen = false)}
			aria-hidden="true"
		></div>
	{/if}

	<aside
		class={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-ink-800 bg-ink-900 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] transition-[transform,width] duration-300 ease-in-out md:sticky md:top-0 md:h-full md:translate-x-0 ${
			drawerOpen ? 'translate-x-0' : '-translate-x-full'
		} ${collapsed ? 'md:w-12' : 'md:w-64'}`}
		aria-label="Main navigation"
	>
		<!-- Top: the logo mark lives in one grid cell as both the home link
		     (expanded) and the expand button (collapsed rail), crossfading in
		     place so it appears to persist. The collapse button shrinks its
		     width to zero instead of display-toggling, so nothing teleports. -->
		<div
			class={`flex items-center px-3 py-3 transition-[padding] duration-300 ease-in-out ${collapsed ? 'md:px-1.5' : ''}`}
		>
			<div class="grid h-9 shrink-0 items-center *:col-start-1 *:row-start-1">
				<a
					href="/"
					class={`flex h-9 items-center pl-2 font-semibold tracking-tight text-ink-100 transition-opacity duration-300 ease-in-out ${collapsed ? 'md:opacity-0' : ''}`}
					inert={collapsed}
				>
					{@render logoMark('size-5 shrink-0 text-lynx-500')}
					<span
						class={`ml-2 max-w-28 ${labelAnim} ${collapsed ? 'md:ml-0 md:max-w-0 md:opacity-0' : ''}`}
					>
						neuron<span class="text-lynx-400">.red</span>
					</span>
				</a>

				<button
					bind:this={expandBtn}
					type="button"
					onclick={toggleSidebar}
					class={`group relative hidden size-9 items-center justify-center rounded-full transition-opacity duration-300 ease-in-out hover:bg-ink-800 md:flex ${collapsed ? '' : 'md:opacity-0'}`}
					inert={!collapsed}
					aria-label="Expand sidebar"
					aria-expanded="false"
				>
					{@render logoMark('size-5 text-lynx-500')}
					{@render tooltip('Expand sidebar')}
				</button>
			</div>

			<button
				bind:this={collapseBtn}
				type="button"
				onclick={toggleSidebar}
				class={`group relative ml-auto flex h-9 shrink-0 items-center justify-center rounded-full text-ink-400 transition-[width,opacity] duration-300 ease-in-out hover:bg-ink-800 hover:text-ink-200 ${collapsed ? 'md:w-0 md:overflow-hidden md:opacity-0' : 'w-9'}`}
				inert={collapsed}
				aria-label="Collapse sidebar"
				aria-expanded="true"
			>
				{@render panelIcon()}
				{@render tooltip('Collapse sidebar', true)}
			</button>
		</div>

		<nav
			class={`flex-1 space-y-1 overflow-y-auto px-3 py-2 transition-[padding] duration-300 ease-in-out ${collapsed ? 'md:overflow-visible md:px-1.5' : ''}`}
		>
			{#each mainNav as item (item.href)}
				<a
					href={item.href}
					onclick={() => (drawerOpen = false)}
					class={`group relative flex h-9 items-center rounded-full px-2 text-sm font-medium ${
						page.url.pathname === item.href
							? 'bg-ink-800 text-ink-100'
							: 'text-ink-400 hover:bg-ink-800 hover:text-ink-200'
					}`}
					aria-current={page.url.pathname === item.href ? 'page' : undefined}
				>
					<svg
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="1.6"
						class="size-5 shrink-0"
						aria-hidden="true"
					>
						{#each item.paths as d (d)}<path
								stroke-linecap="round"
								stroke-linejoin="round"
								{d}
							/>{/each}
					</svg>
					<span
						class={`ml-3 max-w-40 truncate ${labelAnim} ${collapsed ? 'md:ml-0 md:max-w-0 md:opacity-0' : ''}`}
					>
						{item.label}
					</span>
					{@render tooltip(item.label)}
				</a>
			{/each}
		</nav>

		<!-- Bottom, Gemini style: expanded = one row (avatar + name pill
		     stretching to the gear, gear right); collapsed = gear above avatar.
		     The avatar pill never moves.
		     The gear exists twice: the row copy shrinks its width to zero while
		     a rail copy fades in above the avatar (space reserved by animated
		     padding-top), so the move reads as a crossfade, not a jump. -->
		<div
			bind:this={settingsRoot}
			class={`relative flex items-center justify-between p-3 transition-[padding] duration-300 ease-in-out ${collapsed ? 'md:px-1.5 md:pt-12' : ''}`}
		>
			<a
				href={profileHref}
				onclick={() => ((drawerOpen = false), (settingsOpen = false))}
				class={`group relative flex min-w-0 flex-1 items-center rounded-full p-1 hover:bg-ink-800 ${
					page.url.pathname === profileHref ? 'bg-ink-800' : ''
				}`}
				aria-label="Your profile"
				aria-current={page.url.pathname === profileHref ? 'page' : undefined}
			>
				<Avatar
					name={authState.user?.name ?? '?'}
					avatarUrl={authState.user?.avatar_url ?? null}
					class="size-7 text-xs"
				/>
				<span
					class={`ml-2 max-w-36 pr-1.5 ${labelAnim} ${
						collapsed ? 'md:ml-0 md:max-w-0 md:pr-0 md:opacity-0' : ''
					}`}
				>
					<span class="block truncate text-sm font-medium leading-tight text-ink-200">
						{authState.user?.name}
					</span>
					<span class="block truncate text-xs leading-tight text-ink-500">
						@{authState.user?.handle}
					</span>
				</span>
				{@render tooltip('Your profile')}
			</a>

			<!-- Gear, row position (expanded) -->
			<button
				type="button"
				onclick={() => (settingsOpen = !settingsOpen)}
				class={`group relative flex h-9 shrink-0 items-center justify-center rounded-full transition-[width,margin,opacity] duration-300 ease-in-out ${
					collapsed ? 'md:ml-0 md:w-0 md:overflow-hidden md:opacity-0' : 'ml-1 w-9'
				} ${
					settingsOpen
						? 'bg-ink-800 text-ink-100'
						: 'text-ink-400 hover:bg-ink-800 hover:text-ink-200'
				}`}
				inert={collapsed}
				aria-label="Settings"
				aria-haspopup="menu"
				aria-expanded={settingsOpen}
			>
				{@render gearIcon()}
				{@render tooltip('Settings', true)}
			</button>

			<!-- Gear, rail position (collapsed): floats above the avatar -->
			<button
				type="button"
				onclick={() => (settingsOpen = !settingsOpen)}
				class={`group absolute left-1/2 top-2 hidden size-9 -translate-x-1/2 items-center justify-center rounded-full transition-opacity duration-300 ease-in-out md:flex ${
					collapsed ? '' : 'md:opacity-0'
				} ${
					settingsOpen
						? 'bg-ink-800 text-ink-100'
						: 'text-ink-400 hover:bg-ink-800 hover:text-ink-200'
				}`}
				inert={!collapsed}
				aria-label="Settings"
				aria-haspopup="menu"
				aria-expanded={settingsOpen}
			>
				{@render gearIcon()}
				{@render tooltip('Settings')}
			</button>

			<!-- Settings pop-up, Gemini style. One copy serves both gears:
			     expanded/mobile it opens upward above the gear; on the
			     collapsed rail it flies out to the right, bottom-aligned.
			     Nothing clips it — the aside has no overflow set and the
			     rail flyout escapes into the content area (aside is z-50). -->
			{#if settingsOpen}
				<div
					transition:fly={{ y: 6, duration: 150 }}
					class={`absolute right-3 bottom-full z-10 mb-1 w-56 rounded-xl border border-ink-700/60 bg-ink-900 p-1 shadow-xl shadow-black/40 dark:bg-ink-800 ${
						collapsed ? 'md:right-auto md:bottom-3 md:left-full md:mb-0 md:ml-2' : ''
					}`}
					role="menu"
					aria-orientation="vertical"
					aria-label="Settings"
				>
					{#each settingsMenu as item (item.href)}
						<a
							href={item.href}
							onclick={() => ((drawerOpen = false), (settingsOpen = false))}
							class={`flex items-center rounded-lg px-3 py-2 text-sm ${
								page.url.pathname === item.href
									? 'bg-ink-700/60 text-ink-100'
									: 'text-ink-200 hover:bg-ink-700/60'
							}`}
							role="menuitem"
							aria-current={page.url.pathname === item.href ? 'page' : undefined}
						>
							<svg
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="1.6"
								class="size-5 shrink-0 text-ink-400"
								aria-hidden="true"
							>
								{#each item.paths as d (d)}<path
										stroke-linecap="round"
										stroke-linejoin="round"
										{d}
									/>{/each}
							</svg>
							<span class="ml-3 truncate">{item.label}</span>
						</a>
					{/each}
					<div class="my-1 border-t border-ink-700/60" role="separator"></div>
					<button
						onclick={handleLogout}
						class="flex w-full items-center rounded-lg px-3 py-2 text-left text-sm text-red-400 hover:bg-red-500/10"
						role="menuitem"
					>
						<svg
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="1.6"
							class="size-5 shrink-0"
							aria-hidden="true"
						>
							<path
								stroke-linecap="round"
								stroke-linejoin="round"
								d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9"
							/>
						</svg>
						<span class="ml-3">Log out</span>
					</button>
				</div>
			{/if}
		</div>
	</aside>

	<div class="flex min-w-0 flex-1 flex-col">
		<!-- Mobile-only top bar: hamburger + wordmark left, account kebab in
		     its traditional upper-right spot. From md up there is no header
		     at all — the sidebar owns navigation and pages float the
		     kebab's `floating` variant over the page instead, so the full
		     height goes to the page. -->
		<header
			class="sticky top-0 z-30 flex items-center gap-1 bg-ink-950/80 px-3 py-2 pt-[calc(env(safe-area-inset-top)+0.5rem)] backdrop-blur md:hidden"
		>
			<button
				type="button"
				onclick={openDrawer}
				class="rounded-full p-2.5 text-ink-200 hover:bg-ink-800"
				aria-label="Open navigation"
				aria-expanded={drawerOpen}
			>
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="1.6"
					class="size-5"
					aria-hidden="true"
				>
					<path stroke-linecap="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
				</svg>
			</button>
			<a href="/" class="flex items-center gap-2 font-semibold tracking-tight text-ink-100">
				{@render logoMark('size-5 text-lynx-500')}
				<span>neuron<span class="text-lynx-400">.red</span></span>
			</a>
			<div class="ml-auto">
				<AccountMenu variant="navbar" />
			</div>
		</header>

		<VerifyEmailBanner />

		<main class="min-h-0 flex-1 overflow-y-auto">
			{@render children()}
		</main>
	</div>
</div>
