import {
	TIMER_OPTIONS,
	WAVE_PRESETS,
	clamp,
	clampBeatHz,
	clampCarrierHz,
	getBandById,
	getBandForHz
} from '#lib/audio/presets.js';
import { WaveEngine } from '#lib/audio/waveEngine.js';
import { syncThemeChrome } from '#lib/theme.svelte.js';

/** @typedef {import('#lib/audio/presets.js').BrainwaveBandId} BrainwaveBandId */
/** @typedef {import('#lib/audio/presets.js').EntrainmentMode} EntrainmentMode */
/** @typedef {'midnight' | 'red'} NightShiftMode */

export const NIGHT_SHIFT_KEY = 'night-shift';
export const SLEEP_SETTINGS_KEY = 'neuron-red-sleep-settings-v1';

const FADE_OUT_WINDOW_SEC = 30;

/**
 * @typedef {Object} PersistedSleepSettings
 * @property {EntrainmentMode} mode
 * @property {number} beatHz
 * @property {number} carrierHz
 * @property {number} volume
 * @property {number} timerMinutes
 * @property {string | null} activePresetId
 */

/** @type {Readonly<PersistedSleepSettings>} */
export const DEFAULT_SLEEP_SETTINGS = Object.freeze({
	mode: 'binaural',
	beatHz: 3.0,
	carrierHz: 250,
	volume: 0.55,
	timerMinutes: 30,
	activePresetId: 'clinical-delta-3hz'
});

/** @returns {PersistedSleepSettings} */
function readStoredSettings() {
	/** @type {PersistedSleepSettings} */
	const defaults = { ...DEFAULT_SLEEP_SETTINGS };
	if (typeof localStorage === 'undefined') return defaults;
	try {
		const raw = localStorage.getItem(SLEEP_SETTINGS_KEY);
		if (!raw) return defaults;
		const parsed = JSON.parse(raw);
		const mode = parsed.mode === 'isochronic' ? 'isochronic' : 'binaural';
		const beatHz = clampBeatHz(Number(parsed.beatHz ?? defaults.beatHz));
		const carrierHz = clampCarrierHz(Number(parsed.carrierHz ?? defaults.carrierHz));
		const volume = clamp(Number(parsed.volume ?? defaults.volume), 0, 1);
		const timerMinutes = TIMER_OPTIONS.includes(Number(parsed.timerMinutes))
			? Number(parsed.timerMinutes)
			: defaults.timerMinutes;
		const activePresetId =
			typeof parsed.activePresetId === 'string' &&
			WAVE_PRESETS.some((p) => p.id === parsed.activePresetId)
				? parsed.activePresetId
				: null;
		return { mode, beatHz, carrierHz, volume, timerMinutes, activePresetId };
	} catch {
		return defaults;
	}
}

/** @returns {NightShiftMode} */
function readStoredNightShift() {
	if (typeof localStorage === 'undefined') return 'midnight';
	try {
		return localStorage.getItem(NIGHT_SHIFT_KEY) === 'red' ? 'red' : 'midnight';
	} catch {
		return 'midnight';
	}
}

const initial = readStoredSettings();

export const sleepState = $state({
	playing: false,
	/** @type {EntrainmentMode} */
	mode: initial.mode,
	beatHz: initial.beatHz,
	carrierHz: initial.carrierHz,
	volume: initial.volume,
	timerMinutes: initial.timerMinutes,
	remainingSec: initial.timerMinutes * 60,
	fadingOut: false,
	/** @type {string | null} */
	activePresetId: initial.activePresetId,
	/** @type {NightShiftMode} */
	nightShift: readStoredNightShift(),
	dimmed: false,
	/** @type {string | null} */
	audioError: null
});

/** @type {WaveEngine} */
let engine = new WaveEngine();
/** @type {ReturnType<typeof setInterval> | null} */
let countdownInterval = null;
/** @type {ReturnType<typeof setTimeout> | undefined} */
let nightShiftTimer = undefined;
/** @type {{ release: () => Promise<void> } | null} */
let wakeLock = null;

/** Inject a custom engine (used in unit tests). @param {WaveEngine} nextEngine */
export function setWaveEngineForTesting(nextEngine) {
	stopPlayback(0.05);
	engine = nextEngine;
}

/** Sample live stereo FFT & waveform data from the active Web Audio engine. */
export function getLiveSignalSnapshot() {
	return engine.getLiveSignalSnapshot();
}

function persistSettings() {
	if (typeof localStorage === 'undefined') return;
	try {
		localStorage.setItem(
			SLEEP_SETTINGS_KEY,
			JSON.stringify({
				mode: sleepState.mode,
				beatHz: sleepState.beatHz,
				carrierHz: sleepState.carrierHz,
				volume: sleepState.volume,
				timerMinutes: sleepState.timerMinutes,
				activePresetId: sleepState.activePresetId
			})
		);
	} catch {
		// Ignore quota / private-mode storage errors.
	}
}

function clearCountdown() {
	if (countdownInterval !== null) {
		clearInterval(countdownInterval);
		countdownInterval = null;
	}
}

async function acquireWakeLock() {
	try {
		const nav =
			/** @type {Navigator & { wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> } }} */ (
				navigator
			);
		if (nav?.wakeLock && !wakeLock) {
			wakeLock = await nav.wakeLock.request('screen');
		}
	} catch {
		// Wake lock is optional and may be denied in background tabs.
	}
}

function releaseWakeLock() {
	if (!wakeLock) return;
	const current = wakeLock;
	wakeLock = null;
	void current.release().catch(() => {});
}

function syncMediaSession() {
	if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
	try {
		const band = getBandForHz(sleepState.beatHz);
		const modeLabel = sleepState.mode === 'binaural' ? 'Binaural' : 'Isochronic';
		if (typeof MediaMetadata !== 'undefined') {
			navigator.mediaSession.metadata = new MediaMetadata({
				title: `${band.name} · ${sleepState.beatHz.toFixed(1)} Hz`,
				artist: `neuron.red (${modeLabel})`,
				album: band.headline
			});
		}
		navigator.mediaSession.playbackState = sleepState.playing ? 'playing' : 'paused';
		navigator.mediaSession.setActionHandler('play', () => {
			void startPlayback();
		});
		navigator.mediaSession.setActionHandler('pause', () => {
			stopPlayback();
		});
		navigator.mediaSession.setActionHandler('stop', () => {
			stopPlayback();
		});
	} catch {
		// Media Session is progressive enhancement.
	}
}

function startCountdownIfNeeded() {
	clearCountdown();
	sleepState.fadingOut = false;

	if (sleepState.timerMinutes <= 0) {
		sleepState.remainingSec = 0;
		return;
	}

	if (sleepState.remainingSec <= 0) {
		sleepState.remainingSec = sleepState.timerMinutes * 60;
	}

	const fadeWindow = Math.min(
		FADE_OUT_WINDOW_SEC,
		Math.max(5, Math.floor(sleepState.remainingSec * 0.25))
	);

	countdownInterval = setInterval(() => {
		if (!sleepState.playing) {
			clearCountdown();
			return;
		}
		sleepState.remainingSec = Math.max(0, sleepState.remainingSec - 1);

		if (
			!sleepState.fadingOut &&
			sleepState.remainingSec > 0 &&
			sleepState.remainingSec <= fadeWindow
		) {
			sleepState.fadingOut = true;
			engine.scheduleSleepFade(sleepState.remainingSec);
		}

		if (sleepState.remainingSec <= 0) {
			stopPlayback(0.2);
			sleepState.remainingSec = sleepState.timerMinutes * 60;
		}
	}, 1000);
}

/** @param {boolean} [animate] */
function applyNightShiftDom(animate = false) {
	if (typeof document === 'undefined') return;
	const root = document.documentElement;
	const isRed = sleepState.nightShift === 'red';
	const wasRed = root.dataset.nightShift === 'red';

	if (animate && isRed !== wasRed) {
		root.classList.add('theme-switching');
		clearTimeout(nightShiftTimer);
		nightShiftTimer = setTimeout(() => root.classList.remove('theme-switching'), 260);
	}

	if (isRed) {
		root.dataset.nightShift = 'red';
	} else {
		delete root.dataset.nightShift;
	}
	syncThemeChrome(root.classList.contains('dark'), isRed);
}

export function initNightShift() {
	sleepState.nightShift = readStoredNightShift();
	applyNightShiftDom(false);
}

/** @param {NightShiftMode} mode */
export function setNightShift(mode) {
	sleepState.nightShift = mode === 'red' ? 'red' : 'midnight';
	try {
		localStorage.setItem(NIGHT_SHIFT_KEY, sleepState.nightShift);
	} catch {
		// Ignore storage errors.
	}
	applyNightShiftDom(true);
}

export function toggleNightShift() {
	setNightShift(sleepState.nightShift === 'red' ? 'midnight' : 'red');
}

export function toggleDimmed() {
	sleepState.dimmed = !sleepState.dimmed;
}

export function wakeScreen() {
	sleepState.dimmed = false;
}

export async function startPlayback() {
	sleepState.audioError = null;
	try {
		await engine.start({
			mode: sleepState.mode,
			beatHz: sleepState.beatHz,
			carrierHz: sleepState.carrierHz,
			volume: sleepState.volume
		});
		sleepState.playing = true;
		startCountdownIfNeeded();
		syncMediaSession();
		void acquireWakeLock();
	} catch (err) {
		sleepState.playing = false;
		sleepState.audioError =
			err instanceof Error ? err.message : 'Unable to start audio in this browser.';
	}
}

/** @param {number} [fadeOutSec] */
export function stopPlayback(fadeOutSec = 0.5) {
	clearCountdown();
	engine.stop(fadeOutSec);
	sleepState.playing = false;
	sleepState.fadingOut = false;
	sleepState.dimmed = false;
	syncMediaSession();
	releaseWakeLock();
}

export async function togglePlayback() {
	if (sleepState.playing) {
		stopPlayback();
	} else {
		await startPlayback();
	}
}

/** @param {EntrainmentMode} mode */
export function setEntrainmentMode(mode) {
	sleepState.mode = mode === 'isochronic' ? 'isochronic' : 'binaural';
	engine.update({ mode: sleepState.mode });
	persistSettings();
	if (sleepState.playing) syncMediaSession();
}

/** @param {BrainwaveBandId} bandId */
export function selectBand(bandId) {
	const band = getBandById(bandId);
	const matchingPreset =
		WAVE_PRESETS.find((p) => p.band === band.id && p.beatHz === band.defaultHz) ??
		WAVE_PRESETS.find((p) => p.band === band.id) ??
		null;
	sleepState.beatHz = matchingPreset ? matchingPreset.beatHz : band.defaultHz;
	sleepState.carrierHz = matchingPreset ? matchingPreset.carrierHz : band.defaultCarrierHz;
	sleepState.activePresetId = matchingPreset ? matchingPreset.id : null;
	engine.update({ beatHz: sleepState.beatHz, carrierHz: sleepState.carrierHz });
	persistSettings();
	if (sleepState.playing) syncMediaSession();
}

/** @param {string} presetId */
export function applyPreset(presetId) {
	const preset = WAVE_PRESETS.find((p) => p.id === presetId);
	if (!preset) return;
	sleepState.activePresetId = preset.id;
	sleepState.beatHz = preset.beatHz;
	sleepState.carrierHz = preset.carrierHz;
	engine.update({
		beatHz: sleepState.beatHz,
		carrierHz: sleepState.carrierHz
	});
	persistSettings();
	if (sleepState.playing) syncMediaSession();
}

/** @param {number} hz */
export function setBeatHz(hz) {
	sleepState.beatHz = clampBeatHz(hz);
	sleepState.activePresetId = null;
	engine.update({ beatHz: sleepState.beatHz });
	persistSettings();
	if (sleepState.playing) syncMediaSession();
}

/** @param {number} hz */
export function setCarrierHz(hz) {
	sleepState.carrierHz = clampCarrierHz(hz);
	sleepState.activePresetId = null;
	engine.update({ carrierHz: sleepState.carrierHz });
	persistSettings();
}

/** @param {number} volume */
export function setVolume(volume) {
	sleepState.volume = clamp(volume, 0, 1);
	engine.update({ volume: sleepState.volume });
	persistSettings();
}

/** @param {number} minutes */
export function setTimerMinutes(minutes) {
	const safe = TIMER_OPTIONS.includes(minutes) ? minutes : 0;
	sleepState.timerMinutes = safe;
	sleepState.remainingSec = safe * 60;
	sleepState.fadingOut = false;
	if (sleepState.playing) {
		// Restore full envelope in case a previous fade had started, then restart timer.
		void engine.start(
			{
				mode: sleepState.mode,
				beatHz: sleepState.beatHz,
				carrierHz: sleepState.carrierHz,
				volume: sleepState.volume
			},
			0.35
		);
		startCountdownIfNeeded();
	}
	persistSettings();
}

/**
 * Restore audio, preset, volume, and timer settings to their factory defaults
 * without altering bedroom display settings (Red-Shift / Dim).
 */
export function resetSleepSettings() {
	sleepState.mode = DEFAULT_SLEEP_SETTINGS.mode;
	sleepState.beatHz = DEFAULT_SLEEP_SETTINGS.beatHz;
	sleepState.carrierHz = DEFAULT_SLEEP_SETTINGS.carrierHz;
	sleepState.volume = DEFAULT_SLEEP_SETTINGS.volume;
	sleepState.timerMinutes = DEFAULT_SLEEP_SETTINGS.timerMinutes;
	sleepState.remainingSec = DEFAULT_SLEEP_SETTINGS.timerMinutes * 60;
	sleepState.fadingOut = false;
	sleepState.activePresetId = DEFAULT_SLEEP_SETTINGS.activePresetId;

	if (sleepState.playing) {
		void engine.start(
			{
				mode: sleepState.mode,
				beatHz: sleepState.beatHz,
				carrierHz: sleepState.carrierHz,
				volume: sleepState.volume
			},
			0.35
		);
		startCountdownIfNeeded();
		syncMediaSession();
	} else {
		engine.update({
			mode: sleepState.mode,
			beatHz: sleepState.beatHz,
			carrierHz: sleepState.carrierHz,
			volume: sleepState.volume
		});
	}

	if (typeof localStorage !== 'undefined') {
		try {
			localStorage.removeItem(SLEEP_SETTINGS_KEY);
		} catch {
			// Ignore storage errors.
		}
	}
}
