<script>
	import { onDestroy, tick } from 'svelte';
	import { fade, fly } from 'svelte/transition';
	import { WAVE_PRESETS, formatChannelHz, getBinauralFrequencies } from '#lib/audio/presets.js';
	import {
		DEFAULT_SLEEP_SETTINGS,
		applyPreset,
		resetSleepSettings,
		selectBand,
		setBeatHz,
		setCarrierHz,
		setEntrainmentMode,
		setNightShift,
		setTimerMinutes,
		setVolume,
		sleepState,
		toggleDimmed,
		toggleNightShift,
		togglePlayback,
		wakeScreen
	} from '#lib/stores/sleep.svelte.js';
	import { isAuthEnabled } from '#lib/api.js';
	import { authState } from '#lib/stores/auth.svelte.js';
	import { theme } from '#lib/theme.svelte.js';
	import AboutWaves from '#lib/components/AboutWaves.svelte';
	import BrandMark from '#lib/components/BrandMark.svelte';
	import BreathingOrb from '#lib/components/BreathingOrb.svelte';
	import FineTune from '#lib/components/FineTune.svelte';
	import MixControls from '#lib/components/MixControls.svelte';
	import NowPlayingBar from '#lib/components/NowPlayingBar.svelte';
	import SessionPicker from '#lib/components/SessionPicker.svelte';
	import SignalInspector from '#lib/components/SignalInspector.svelte';
	import ThemePicker from '#lib/components/ThemePicker.svelte';

	let activePreset = $derived(WAVE_PRESETS.find((p) => p.id === sleepState.activePresetId) ?? null);
	let isDefaultSettings = $derived(
		sleepState.mode === DEFAULT_SLEEP_SETTINGS.mode &&
			Math.abs(sleepState.beatHz - DEFAULT_SLEEP_SETTINGS.beatHz) < 1e-4 &&
			sleepState.carrierHz === DEFAULT_SLEEP_SETTINGS.carrierHz &&
			Math.abs(sleepState.volume - DEFAULT_SLEEP_SETTINGS.volume) < 1e-4 &&
			sleepState.timerMinutes === DEFAULT_SLEEP_SETTINGS.timerMinutes &&
			sleepState.activePresetId === DEFAULT_SLEEP_SETTINGS.activePresetId
	);
	let stereo = $derived(getBinauralFrequencies(sleepState.carrierHz, sleepState.beatHz));

	/** @type {'dusk' | 'paper' | 'red'} */
	let paletteMode = $derived(
		sleepState.nightShift === 'red' ? 'red' : theme.dark ? 'dusk' : 'paper'
	);

	let dimBtn = $state(/** @type {HTMLButtonElement | undefined} */ (undefined));
	let veilBtn = $state(/** @type {HTMLButtonElement | undefined} */ (undefined));
	let heroEl = $state(/** @type {HTMLElement | undefined} */ (undefined));
	let appearanceRoot = $state(/** @type {HTMLDivElement | undefined} */ (undefined));

	let appearanceOpen = $state(false);
	let aboutOpen = $state(false);
	let heroOutOfView = $state(false);
	let wasDimmed = false;

	// Move focus cleanly into the screen-off veil when Dim activates, and return
	// focus to the Dim button when waking so keyboard users never lose their place.
	$effect(() => {
		const isDimmed = sleepState.dimmed;
		if (isDimmed && !wasDimmed) {
			wasDimmed = true;
			appearanceOpen = false;
			void tick().then(() => veilBtn?.focus({ preventScroll: true }));
		} else if (!isDimmed && wasDimmed) {
			wasDimmed = false;
			void tick().then(() => dimBtn?.focus({ preventScroll: true }));
		}
	});

	// Reveal the mobile NowPlayingBar once the hero orb scrolls out of the viewport.
	$effect(() => {
		const el = heroEl;
		if (!el || typeof IntersectionObserver === 'undefined') return;
		const observer = new IntersectionObserver(
			(entries) => {
				const entry = entries[0];
				if (entry) heroOutOfView = !entry.isIntersecting;
			},
			{ threshold: 0.1 }
		);
		observer.observe(el);
		return () => observer.disconnect();
	});

	/** @param {KeyboardEvent} e */
	function handleKeydown(e) {
		if (e.key === 'Escape') {
			if (sleepState.dimmed) {
				wakeScreen();
				return;
			}
			if (appearanceOpen) {
				appearanceOpen = false;
				return;
			}
		}
		// Never let Space toggle audio while the screen is blacked out in Dim mode.
		if (sleepState.dimmed) return;

		if (e.code === 'Space' && !e.metaKey && !e.ctrlKey && !e.altKey) {
			const target = /** @type {HTMLElement | null} */ (e.target);
			const tag = target?.tagName;
			if (tag && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(tag)) return;
			if (target?.isContentEditable) return;
			e.preventDefault();
			void togglePlayback();
		}
	}

	/** @param {MouseEvent} e */
	function handleDocumentClick(e) {
		if (appearanceOpen && !appearanceRoot?.contains(/** @type {Node} */ (e.target))) {
			appearanceOpen = false;
		}
	}

	function openAboutSection() {
		aboutOpen = true;
		void tick().then(() => {
			document
				.getElementById('about-waves')
				?.scrollIntoView({ behavior: 'smooth', block: 'start' });
		});
	}

	onDestroy(() => {
		// Leave audio running across in-app route transitions, only ensure
		// sleep veil doesn't get stranded if the user leaves this page.
		if (sleepState.dimmed) wakeScreen();
	});
</script>

<svelte:window onkeydown={handleKeydown} />
<svelte:document onclick={handleDocumentClick} />

{#if sleepState.dimmed}
	<button
		bind:this={veilBtn}
		type="button"
		transition:fade={{ duration: 350 }}
		onclick={wakeScreen}
		class="fixed inset-0 z-[100] flex cursor-pointer items-center justify-center bg-[#000000] px-6 text-center focus:outline-none"
		aria-label="Screen dimmed. Tap anywhere or press Escape to brighten."
	>
		<span class="veil-hint text-xs tracking-wide text-ink-400 select-none">
			Screen dimmed · Tap anywhere or press Escape to brighten
		</span>
	</button>
{/if}

<div
	class={`relative flex min-h-full flex-col pr-[max(1rem,env(safe-area-inset-right))] pb-[calc(env(safe-area-inset-bottom)+5.5rem)] pl-[max(1rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] lg:pb-12 ${
		authState.user ? 'pt-4 md:pt-8' : 'pt-[calc(env(safe-area-inset-top)+1rem)] md:pt-8'
	}`}
	inert={sleepState.dimmed}
>
	<!-- Quiet top utility bar -->
	<header
		class="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-2 gap-y-2 sm:flex-nowrap sm:gap-3"
	>
		{#if !authState.user}
			<div class="flex shrink-0 items-center gap-2 sm:gap-2.5">
				<BrandMark variant="compact" class="size-7 shrink-0 sm:size-9" />
				<div>
					<h1
						class="font-brand text-sm font-medium tracking-[0.02em] whitespace-nowrap text-ink-100 sm:text-base"
					>
						neuron<span class="text-lynx-400">.red</span>
					</h1>
					<p class="hidden text-2xs text-ink-400 sm:block">Tuning your brainwaves for deep sleep</p>
				</div>
			</div>
		{/if}

		<div class="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
			{#if !authState.user}
				<div bind:this={appearanceRoot} class="relative">
					<button
						type="button"
						onclick={() => (appearanceOpen = !appearanceOpen)}
						aria-expanded={appearanceOpen}
						aria-haspopup="dialog"
						aria-label="Display appearance"
						title="Light, Dark, or System appearance"
						class={`inline-flex size-8 cursor-pointer items-center justify-center rounded-full border transition-colors sm:size-9 ${
							appearanceOpen
								? 'border-lynx-500/60 bg-ink-800 text-ink-100'
								: 'border-ink-700/70 bg-ink-900/80 text-ink-300 hover:border-ink-600 hover:text-ink-100'
						}`}
					>
						{#if theme.dark}
							<svg
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="1.6"
								class="size-4"
								aria-hidden="true"
							>
								<path
									stroke-linecap="round"
									stroke-linejoin="round"
									d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z"
								/>
							</svg>
						{:else}
							<svg
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="1.6"
								class="size-4"
								aria-hidden="true"
							>
								<path
									stroke-linecap="round"
									stroke-linejoin="round"
									d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z"
								/>
							</svg>
						{/if}
					</button>

					{#if appearanceOpen}
						<div
							transition:fly={{ y: -6, duration: 150 }}
							role="dialog"
							aria-label="Appearance"
							class="absolute top-full right-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-ink-700/70 bg-ink-900 p-3.5 shadow-xl shadow-black/35"
						>
							<div class="mb-2.5 flex items-center justify-between">
								<p class="text-xs font-medium text-ink-200">Appearance</p>
								{#if sleepState.nightShift === 'red'}
									<span class="text-2xs text-lynx-300">Red-Shift active</span>
								{/if}
							</div>
							<ThemePicker
								onSelect={() => {
									if (sleepState.nightShift === 'red') setNightShift('midnight');
								}}
							/>
						</div>
					{/if}
				</div>
			{/if}

			<button
				type="button"
				onclick={() => toggleNightShift()}
				aria-pressed={sleepState.nightShift === 'red'}
				class={`inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full border px-2 py-1 text-2xs font-medium whitespace-nowrap transition-colors sm:min-h-9 sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs ${
					sleepState.nightShift === 'red'
						? 'border-lynx-500/60 bg-lynx-500/15 text-lynx-300'
						: 'border-ink-700/70 bg-ink-900/80 text-ink-300 hover:border-ink-600 hover:text-ink-100'
				}`}
				title="Toggle zero-blue Red-Shift mode for dark bedrooms"
			>
				<span
					class={`size-2 shrink-0 rounded-full ${
						sleepState.nightShift === 'red'
							? 'bg-lynx-400 shadow-[0_0_8px_var(--color-lynx-400)]'
							: 'bg-lynx-500/70'
					}`}
					aria-hidden="true"
				></span>
				<span>Red-Shift</span>
			</button>

			<button
				bind:this={dimBtn}
				type="button"
				onclick={() => toggleDimmed()}
				aria-pressed={sleepState.dimmed}
				class="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full border border-ink-700/70 bg-ink-900/80 px-2 py-1 text-2xs font-medium whitespace-nowrap text-ink-300 transition-colors hover:border-ink-600 hover:text-ink-100 sm:min-h-9 sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs"
				title="Black out screen for a dark bedroom"
			>
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="1.6"
					class="size-3.5 shrink-0"
					aria-hidden="true"
				>
					<path
						stroke-linecap="round"
						stroke-linejoin="round"
						d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88"
					/>
				</svg>
				<span>Dim</span>
			</button>

			{#if isAuthEnabled() && !authState.user}
				<a
					href="/login"
					class="inline-flex min-h-8 items-center rounded-full border border-ink-700/70 bg-ink-900/80 px-2 py-1 text-2xs font-medium whitespace-nowrap text-ink-300 transition-colors hover:border-lynx-500/50 hover:text-ink-100 sm:min-h-9 sm:px-3 sm:py-1.5 sm:text-xs"
				>
					Log in
				</a>
			{/if}
		</div>
	</header>

	<!-- Two-column desktop (sticky player left, sessions & tools right); single flow on mobile -->
	<div
		class="mx-auto mt-4 grid w-full max-w-5xl flex-1 grid-cols-1 items-start gap-6 lg:mt-6 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-8"
	>
		<!-- Left sticky column: Hero orb + Output mode + Mix & Timer -->
		<div class="space-y-5 lg:sticky lg:top-6">
			<section
				bind:this={heroEl}
				class="flex w-full flex-col items-center py-1"
				aria-label="Playback and breathing guide"
			>
				<BreathingOrb
					playing={sleepState.playing}
					beatHz={sleepState.beatHz}
					{paletteMode}
					dimmed={sleepState.dimmed}
					timerMinutes={sleepState.timerMinutes}
					remainingSec={sleepState.remainingSec}
					fadingOut={sleepState.fadingOut}
					onToggle={() => void togglePlayback()}
				/>

				<p class="mt-2 text-center text-xs text-ink-400">
					{#if sleepState.mode === 'binaural'}
						<span>Headphones on</span>
						<span class="mx-1.5 text-ink-500" aria-hidden="true">·</span>
						<span class="tabular-nums">L {formatChannelHz(stereo.leftHz)}</span>
						<span class="mx-1 text-ink-500" aria-hidden="true">·</span>
						<span class="tabular-nums">R {formatChannelHz(stereo.rightHz)} Hz</span>
					{:else}
						<span>Speakers or headphones</span>
						<span class="mx-1.5 text-ink-500" aria-hidden="true">·</span>
						<span class="tabular-nums">{sleepState.carrierHz} Hz</span>
						<span>pulsed at</span>
						<span class="tabular-nums">{sleepState.beatHz.toFixed(1)} Hz</span>
					{/if}
				</p>

				{#if sleepState.audioError}
					<p
						class="mt-3 rounded-lg border border-red-400/40 bg-red-400/10 px-3 py-2 text-xs text-red-400"
						role="alert"
					>
						{sleepState.audioError}
					</p>
				{/if}
			</section>

			<!-- Delivery mode native radio segmented control -->
			<fieldset>
				<legend class="sr-only">Entrainment delivery mode</legend>
				<div
					class="mx-auto grid max-w-md grid-cols-2 gap-1.5 rounded-2xl border border-ink-800 bg-ink-900/90 p-1.5"
				>
					<label class="cursor-pointer">
						<input
							type="radio"
							name="entrainment-mode"
							value="binaural"
							checked={sleepState.mode === 'binaural'}
							onchange={() => setEntrainmentMode('binaural')}
							class="peer sr-only"
						/>
						<span
							class={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 py-2 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-lynx-500 ${
								sleepState.mode === 'binaural'
									? 'bg-ink-800 text-ink-100 shadow-sm ring-1 ring-lynx-500/40'
									: 'text-ink-400 hover:text-ink-200'
							}`}
						>
							<svg
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="1.6"
								class="size-4 shrink-0"
								aria-hidden="true"
							>
								<path
									stroke-linecap="round"
									stroke-linejoin="round"
									d="M4.5 12a7.5 7.5 0 0 1 15 0v5.25a2.25 2.25 0 0 1-2.25 2.25h-.75a1.5 1.5 0 0 1-1.5-1.5v-3a1.5 1.5 0 0 1 1.5-1.5h3m-15 0h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-.75A2.25 2.25 0 0 1 4.5 17.25V12Z"
								/>
							</svg>
							<span class="text-left leading-tight">
								<span class="block text-xs font-medium sm:text-sm">Binaural</span>
								<span class="block text-2xs text-ink-400">Headphones</span>
							</span>
						</span>
					</label>

					<label class="cursor-pointer">
						<input
							type="radio"
							name="entrainment-mode"
							value="isochronic"
							checked={sleepState.mode === 'isochronic'}
							onchange={() => setEntrainmentMode('isochronic')}
							class="peer sr-only"
						/>
						<span
							class={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-3 py-2 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-lynx-500 ${
								sleepState.mode === 'isochronic'
									? 'bg-ink-800 text-ink-100 shadow-sm ring-1 ring-lynx-500/40'
									: 'text-ink-400 hover:text-ink-200'
							}`}
						>
							<svg
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								stroke-width="1.6"
								class="size-4 shrink-0"
								aria-hidden="true"
							>
								<path
									stroke-linecap="round"
									stroke-linejoin="round"
									d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z"
								/>
							</svg>
							<span class="text-left leading-tight">
								<span class="block text-xs font-medium sm:text-sm">Isochronic</span>
								<span class="block text-2xs text-ink-400">Speakers</span>
							</span>
						</span>
					</label>
				</div>
			</fieldset>

			<!-- Everyday volume & timer controls -->
			<MixControls
				volume={sleepState.volume}
				timerMinutes={sleepState.timerMinutes}
				onVolume={setVolume}
				onTimerMinutes={setTimerMinutes}
			/>
		</div>

		<!-- Right column: Primary Sessions, collapsible Fine-tune, Inspector, About -->
		<div class="space-y-4">
			<SessionPicker activePresetId={sleepState.activePresetId} onSelectPreset={applyPreset} />

			<FineTune
				beatHz={sleepState.beatHz}
				carrierHz={sleepState.carrierHz}
				onSelectBand={selectBand}
				onBeatHz={setBeatHz}
				onCarrierHz={setCarrierHz}
			/>

			<SignalInspector
				playing={sleepState.playing}
				mode={sleepState.mode}
				beatHz={sleepState.beatHz}
				carrierHz={sleepState.carrierHz}
				{paletteMode}
				presetReference={activePreset?.reference ?? null}
			/>

			<AboutWaves bind:open={aboutOpen} />

			<!-- Gentle listening safety note + footer About link & reset button -->
			<footer class="px-2 pt-1 text-center text-2xs leading-relaxed text-ink-400">
				<p>
					Keep volume comfortable and low for sleep. Use headphones for binaural stereo beats, or
					switch to isochronic tones for bedside speakers.
				</p>
				{#if !aboutOpen}
					<button
						type="button"
						onclick={openAboutSection}
						class="mt-1.5 cursor-pointer text-2xs font-medium text-link transition-colors hover:text-link-hover"
					>
						About the science &amp; Red-Shift
					</button>
				{/if}
				<div class="mt-3 flex justify-center">
					<button
						type="button"
						onclick={resetSleepSettings}
						disabled={isDefaultSettings}
						title="Restore Clinical Delta, Binaural, 55% volume, and 30 min timer"
						class="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-ink-700/80 bg-ink-900/80 px-3.5 py-1.5 text-xs font-medium text-ink-200 transition-colors hover:border-ink-500 hover:bg-ink-800/80 hover:text-ink-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lynx-500 disabled:cursor-default disabled:border-ink-800/80 disabled:bg-ink-900/40 disabled:text-ink-500 disabled:hover:border-ink-800/80 disabled:hover:bg-ink-900/40 disabled:hover:text-ink-500"
					>
						<svg
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="1.6"
							class="size-3.5 shrink-0"
							aria-hidden="true"
						>
							<path
								stroke-linecap="round"
								stroke-linejoin="round"
								d="M9 15 3 9m0 0 6-6M3 9h12a6 6 0 0 1 0 12h-3"
							/>
						</svg>
						<span>Reset to defaults</span>
					</button>
				</div>
			</footer>
		</div>
	</div>
</div>

{#if heroOutOfView && !sleepState.dimmed}
	<NowPlayingBar
		playing={sleepState.playing}
		beatHz={sleepState.beatHz}
		mode={sleepState.mode}
		timerMinutes={sleepState.timerMinutes}
		remainingSec={sleepState.remainingSec}
		fadingOut={sleepState.fadingOut}
		onToggle={() => void togglePlayback()}
	/>
{/if}
