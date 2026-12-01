<script>
	import { onDestroy } from 'svelte';
	import {
		BRAINWAVE_BANDS,
		MAX_BEAT_HZ,
		MAX_CARRIER_HZ,
		MIN_BEAT_HZ,
		MIN_CARRIER_HZ,
		TIMER_OPTIONS,
		WAVE_PRESETS,
		formatChannelHz,
		formatTimerOption,
		getBandForHz,
		getBinauralFrequencies,
		isOptimalBinauralCarrier
	} from '#lib/audio/presets.js';
	import {
		applyPreset,
		selectBand,
		setBeatHz,
		setCarrierHz,
		setEntrainmentMode,
		setNoiseLevel,
		setTimerMinutes,
		setVolume,
		sleepState,
		stopPlayback,
		toggleDimmed,
		toggleNightShift,
		togglePlayback,
		wakeScreen
	} from '#lib/stores/sleep.svelte.js';
	import { authState } from '#lib/stores/auth.svelte.js';
	import AccountMenu from '#lib/components/AccountMenu.svelte';
	import AboutWaves from '#lib/components/AboutWaves.svelte';
	import BreathingOrb from '#lib/components/BreathingOrb.svelte';
	import SignalInspector from '#lib/components/SignalInspector.svelte';

	let activeBand = $derived(getBandForHz(sleepState.beatHz));
	let activePreset = $derived(WAVE_PRESETS.find((p) => p.id === sleepState.activePresetId) ?? null);
	let stereo = $derived(getBinauralFrequencies(sleepState.carrierHz, sleepState.beatHz));

	let carrierLabel = $derived(
		isOptimalBinauralCarrier(sleepState.carrierHz)
			? 'Optimal binaural (200–500 Hz)'
			: 'Warm low (softer lock)'
	);

	/** @param {KeyboardEvent} e */
	function handleKeydown(e) {
		if (e.key === 'Escape' && sleepState.dimmed) {
			wakeScreen();
			return;
		}
		if (e.code === 'Space' && !e.metaKey && !e.ctrlKey && !e.altKey) {
			const tag = /** @type {HTMLElement | null} */ (e.target)?.tagName;
			if (tag && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(tag)) return;
			e.preventDefault();
			void togglePlayback();
		}
	}

	function handleSurfaceWake() {
		if (sleepState.dimmed) {
			wakeScreen();
		}
	}

	onDestroy(() => {
		// Leave audio running across in-app route transitions, only ensure
		// sleep veil doesn't get stranded if the user leaves this page.
		if (sleepState.dimmed) wakeScreen();
	});
</script>

<svelte:window onkeydown={handleKeydown} />

<div
	class="relative flex min-h-full flex-col px-4 pt-5 pb-12 sm:px-6 md:pt-8"
	onclick={handleSurfaceWake}
	role="presentation"
>
	{#if authState.user}
		<AccountMenu />
	{/if}

	<!-- Quiet top utility bar -->
	<header
		class={`mx-auto flex w-full max-w-2xl items-center justify-between gap-3 transition-opacity duration-700 ${
			sleepState.dimmed ? 'pointer-events-none opacity-15' : 'opacity-100'
		} ${authState.user ? 'md:pr-12' : ''}`}
	>
		<div class="flex items-center gap-2.5">
			<span
				class="flex size-8 items-center justify-center rounded-full border border-ink-700/70 bg-ink-900/80 text-lynx-400"
				aria-hidden="true"
			>
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="1.6"
					class="size-4"
				>
					<path
						stroke-linecap="round"
						stroke-linejoin="round"
						d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z"
					/>
				</svg>
			</span>
			<div>
				<h1 class="text-base font-semibold tracking-tight text-ink-100">
					neuron<span class="text-lynx-400">.red</span>
				</h1>
				<p class="text-[11px] text-ink-500">Sleep Wave Studio</p>
			</div>
		</div>

		<div class="flex items-center gap-2">
			<button
				type="button"
				onclick={(e) => {
					e.stopPropagation();
					toggleNightShift();
				}}
				aria-pressed={sleepState.nightShift === 'red'}
				class={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
					sleepState.nightShift === 'red'
						? 'border-lynx-500/60 bg-lynx-500/15 text-lynx-300'
						: 'border-ink-700/70 bg-ink-900/80 text-ink-300 hover:border-ink-600 hover:text-ink-100'
				}`}
				title="Switch between Midnight Amber and zero-blue Red-Shift"
			>
				<span
					class={`size-2 rounded-full ${
						sleepState.nightShift === 'red'
							? 'bg-lynx-400 shadow-[0_0_8px_var(--color-lynx-400)]'
							: 'bg-lynx-500/70'
					}`}
					aria-hidden="true"
				></span>
				<span>Red-Shift</span>
			</button>

			<button
				type="button"
				onclick={(e) => {
					e.stopPropagation();
					toggleDimmed();
				}}
				aria-pressed={sleepState.dimmed}
				class="inline-flex items-center gap-1.5 rounded-full border border-ink-700/70 bg-ink-900/80 px-3 py-1.5 text-xs font-medium text-ink-300 transition-colors hover:border-ink-600 hover:text-ink-100"
				title="Dim surrounding controls for a dark bedroom"
			>
				<svg
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="1.6"
					class="size-3.5"
					aria-hidden="true"
				>
					<path
						stroke-linecap="round"
						stroke-linejoin="round"
						d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z"
					/>
				</svg>
				<span class="hidden sm:inline">Dim</span>
			</button>

			<a
				href="#about-waves"
				onclick={(e) => e.stopPropagation()}
				class="rounded-full border border-ink-700/70 bg-ink-900/80 px-3 py-1.5 text-xs font-medium text-ink-300 transition-colors hover:border-ink-600 hover:text-ink-100"
			>
				About
			</a>

			{#if !authState.user}
				<a
					href="/login"
					onclick={(e) => e.stopPropagation()}
					class="rounded-full border border-ink-700/70 bg-ink-900/80 px-3 py-1.5 text-xs font-medium text-ink-300 transition-colors hover:border-lynx-500/50 hover:text-ink-100"
				>
					Log in
				</a>
			{/if}
		</div>
	</header>

	<div class="mx-auto mt-4 flex w-full max-w-2xl flex-1 flex-col items-center">
		<!-- Breathing orb hero (stays visible even in dimmed mode) -->
		<section
			class="flex w-full flex-col items-center py-2"
			aria-label="Playback and breathing guide"
		>
			<div onclick={(e) => e.stopPropagation()} role="presentation">
				<BreathingOrb
					playing={sleepState.playing}
					beatHz={sleepState.beatHz}
					nightShift={sleepState.nightShift}
					dimmed={sleepState.dimmed}
					timerMinutes={sleepState.timerMinutes}
					remainingSec={sleepState.remainingSec}
					fadingOut={sleepState.fadingOut}
					onToggle={() => void togglePlayback()}
				/>
			</div>

			{#if sleepState.dimmed}
				<p class="mt-2 text-xs tracking-wide text-ink-500">
					Screen dimmed · Tap anywhere to brighten
				</p>
			{:else}
				<p class="mt-1 text-center text-xs text-ink-400">
					{#if sleepState.mode === 'binaural'}
						<span class="tabular-nums">L {formatChannelHz(stereo.leftHz)} Hz</span>
						<span class="mx-1.5 text-ink-700">·</span>
						<span class="tabular-nums">R {formatChannelHz(stereo.rightHz)} Hz</span>
						<span class="mx-1.5 text-ink-700">·</span>
						<span>Stereo headphones</span>
					{:else}
						<span class="tabular-nums">{sleepState.carrierHz} Hz</span>
						<span>pulsed at</span>
						<span class="tabular-nums">{sleepState.beatHz.toFixed(1)} Hz</span>
						<span class="mx-1.5 text-ink-700">·</span>
						<span>Speakers or headphones</span>
					{/if}
				</p>
			{/if}

			{#if sleepState.audioError}
				<p
					class="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-400"
					role="alert"
				>
					{sleepState.audioError}
				</p>
			{/if}
		</section>

		<!-- Main controls (gently dimmed in Sleep Veil mode) -->
		<div
			class={`mt-4 w-full space-y-5 transition-opacity duration-700 ${
				sleepState.dimmed ? 'pointer-events-none opacity-15' : 'opacity-100'
			}`}
		>
			<!-- Delivery mode toggle: Binaural vs Isochronic -->
			<div
				class="mx-auto grid max-w-md grid-cols-2 gap-1.5 rounded-2xl border border-ink-800 bg-ink-900/90 p-1.5"
				role="radiogroup"
				aria-label="Entrainment delivery mode"
			>
				<button
					type="button"
					role="radio"
					aria-checked={sleepState.mode === 'binaural'}
					onclick={() => setEntrainmentMode('binaural')}
					class={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium transition-colors sm:text-sm ${
						sleepState.mode === 'binaural'
							? 'bg-ink-800 text-ink-100 shadow-sm ring-1 ring-lynx-500/35'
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
					<span>Binaural</span>
				</button>

				<button
					type="button"
					role="radio"
					aria-checked={sleepState.mode === 'isochronic'}
					onclick={() => setEntrainmentMode('isochronic')}
					class={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium transition-colors sm:text-sm ${
						sleepState.mode === 'isochronic'
							? 'bg-ink-800 text-ink-100 shadow-sm ring-1 ring-lynx-500/35'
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
					<span>Isochronic</span>
				</button>
			</div>

			<!-- Brainwave band selector (Delta, Theta, Alpha, Beta) -->
			<section aria-label="Brainwave bands">
				<div class="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
					{#each BRAINWAVE_BANDS as band (band.id)}
						{@const selected = activeBand.id === band.id}
						<button
							type="button"
							onclick={() => selectBand(band.id)}
							aria-pressed={selected}
							class={`flex flex-col items-start rounded-2xl border p-3.5 text-left transition-all ${
								selected
									? 'border-lynx-500/55 bg-ink-900 shadow-lg shadow-black/25'
									: 'border-ink-800 bg-ink-900/55 hover:border-ink-700 hover:bg-ink-900/90'
							}`}
						>
							<div class="flex w-full items-center justify-between">
								<span
									class={`text-sm font-semibold ${selected ? 'text-lynx-300' : 'text-ink-200'}`}
								>
									{band.name}
								</span>
								<span
									class={`text-xs font-medium ${selected ? 'text-lynx-400' : 'text-ink-500'}`}
									aria-hidden="true"
								>
									{band.symbol}
								</span>
							</div>
							<span class="mt-1 text-xs text-ink-400 tabular-nums">
								{band.minHz}–{band.maxHz} Hz
							</span>
							<span class="mt-2 line-clamp-1 text-[11px] text-ink-500">
								{band.headline}
							</span>
						</button>
					{/each}
				</div>
				<p class="mt-2.5 px-1 text-xs leading-relaxed text-ink-400">
					<span class="font-medium text-ink-200">{activeBand.name}:</span>
					{activeBand.description}
				</p>
			</section>

			<!-- Curated bedside presets -->
			<section aria-label="Quick presets">
				<div class="mb-2 flex items-center justify-between px-1">
					<h2 class="text-xs font-medium tracking-wider text-ink-400 uppercase">Presets</h2>
					{#if sleepState.playing}
						<button
							type="button"
							onclick={() => stopPlayback()}
							class="text-xs text-ink-500 transition-colors hover:text-ink-300"
						>
							Stop audio
						</button>
					{/if}
				</div>
				<div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
					{#each WAVE_PRESETS as preset (preset.id)}
						{@const isCurrent = sleepState.activePresetId === preset.id}
						<button
							type="button"
							onclick={() => applyPreset(preset.id)}
							aria-pressed={isCurrent}
							class={`flex flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
								isCurrent
									? 'border-lynx-500/60 bg-lynx-500/12 text-ink-100'
									: 'border-ink-800 bg-ink-900/65 text-ink-300 hover:border-ink-700 hover:bg-ink-900'
							}`}
						>
							<div class="flex w-full items-baseline justify-between gap-2">
								<span
									class={`truncate text-xs font-semibold ${
										isCurrent ? 'text-lynx-200' : 'text-ink-200'
									}`}
								>
									{preset.name}
								</span>
								<span class="shrink-0 text-[11px] text-ink-500 tabular-nums">
									{preset.beatHz.toFixed(1)} Hz
								</span>
							</div>
							<span class="mt-0.5 line-clamp-1 text-[11px] text-ink-400">
								{preset.subtitle}
							</span>
						</button>
					{/each}
				</div>

				{#if activePreset}
					<div class="mt-2.5 rounded-xl border border-ink-800/80 bg-ink-900/50 px-3.5 py-3">
						<p class="text-xs leading-relaxed text-ink-200">
							<span class="font-medium text-lynx-300">When to use:</span>
							{activePreset.whenToUse}
						</p>
						<p class="mt-1.5 text-[11px] leading-relaxed text-ink-500">
							<span class="font-medium text-ink-400">Clinical basis:</span>
							{activePreset.reference}
						</p>
					</div>
				{/if}
			</section>

			<!-- Fine-tuning & sleep timer card -->
			<section
				class="space-y-5 rounded-2xl border border-ink-800 bg-ink-900/75 p-5 shadow-xl shadow-black/20"
				aria-label="Fine tuning and timer"
			>
				<!-- Beat Frequency -->
				<div>
					<div class="mb-1 flex items-baseline justify-between">
						<label for="beat-hz" class="text-xs font-medium text-ink-200"> Wave frequency </label>
						<span class="text-xs text-lynx-300 tabular-nums">
							{sleepState.beatHz.toFixed(1)} Hz · {sleepState.beatHz < 0.5
								? 'Sub-Delta'
								: activeBand.name}
						</span>
					</div>
					<input
						id="beat-hz"
						type="range"
						class="sleep-slider"
						min={MIN_BEAT_HZ}
						max={MAX_BEAT_HZ}
						step="0.1"
						value={sleepState.beatHz}
						oninput={(e) => setBeatHz(Number(e.currentTarget.value))}
					/>
					<div class="flex justify-between text-[10px] text-ink-500 tabular-nums">
						<span>0.1 Hz (Sub-δ)</span>
						<span>4 Hz</span>
						<span>8 Hz</span>
						<span>13 Hz</span>
						<span>30 Hz (Beta)</span>
					</div>
				</div>

				<!-- Carrier Pitch -->
				<div>
					<div class="mb-1 flex items-baseline justify-between">
						<label for="carrier-hz" class="text-xs font-medium text-ink-200"> Carrier pitch </label>
						<span class="text-xs text-ink-300 tabular-nums">
							{sleepState.carrierHz} Hz · {carrierLabel}
						</span>
					</div>
					<input
						id="carrier-hz"
						type="range"
						class="sleep-slider"
						min={MIN_CARRIER_HZ}
						max={MAX_CARRIER_HZ}
						step="1"
						value={sleepState.carrierHz}
						oninput={(e) => setCarrierHz(Number(e.currentTarget.value))}
					/>
				</div>

				<!-- Volume + Soft Brown Noise side by side on sm+ -->
				<div class="grid gap-5 sm:grid-cols-2">
					<div>
						<div class="mb-1 flex items-baseline justify-between">
							<label for="master-volume" class="text-xs font-medium text-ink-200"> Volume </label>
							<span class="text-xs text-ink-300 tabular-nums">
								{Math.round(sleepState.volume * 100)}%
							</span>
						</div>
						<input
							id="master-volume"
							type="range"
							class="sleep-slider"
							min="0"
							max="1"
							step="0.01"
							value={sleepState.volume}
							oninput={(e) => setVolume(Number(e.currentTarget.value))}
						/>
					</div>

					<div>
						<div class="mb-1 flex items-baseline justify-between">
							<label for="brown-noise" class="text-xs font-medium text-ink-200">
								Warm noise bed
							</label>
							<span class="text-xs text-ink-300 tabular-nums">
								{sleepState.noiseLevel === 0
									? 'Off'
									: `${Math.round(sleepState.noiseLevel * 100)}%`}
							</span>
						</div>
						<input
							id="brown-noise"
							type="range"
							class="sleep-slider"
							min="0"
							max="1"
							step="0.01"
							value={sleepState.noiseLevel}
							oninput={(e) => setNoiseLevel(Number(e.currentTarget.value))}
						/>
					</div>
				</div>

				<!-- Sleep Timer -->
				<div class="border-t border-ink-800/80 pt-4">
					<div class="mb-2.5 flex items-baseline justify-between">
						<span class="text-xs font-medium text-ink-200">Sleep timer</span>
						<span class="text-[11px] text-ink-500">
							{sleepState.timerMinutes === 0 ? 'Continuous playback' : 'Gentle 30s fade-out at end'}
						</span>
					</div>
					<div class="flex flex-wrap gap-2" role="radiogroup" aria-label="Sleep timer duration">
						{#each TIMER_OPTIONS as mins (mins)}
							{@const selected = sleepState.timerMinutes === mins}
							<button
								type="button"
								role="radio"
								aria-checked={selected}
								onclick={() => setTimerMinutes(mins)}
								class={`rounded-xl border px-3 py-1.5 text-xs font-medium tabular-nums transition-colors ${
									selected
										? 'border-lynx-500/60 bg-lynx-500/15 text-lynx-200'
										: 'border-ink-800 bg-ink-950/60 text-ink-400 hover:border-ink-700 hover:text-ink-200'
								}`}
							>
								{formatTimerOption(mins)}
							</button>
						{/each}
					</div>
				</div>
			</section>

			<!-- Live signal verification & research specs -->
			<SignalInspector
				playing={sleepState.playing}
				mode={sleepState.mode}
				beatHz={sleepState.beatHz}
				carrierHz={sleepState.carrierHz}
				nightShift={sleepState.nightShift}
			/>

			<!-- About & psychoacoustic methodology -->
			<AboutWaves />

			<!-- Gentle listening safety note -->
			<p class="px-2 text-center text-[11px] leading-relaxed text-ink-500">
				Keep volume comfortable and low for sleep. Use headphones for binaural stereo beats, or
				switch to isochronic tones for bedside speakers.
			</p>
		</div>
	</div>
</div>
