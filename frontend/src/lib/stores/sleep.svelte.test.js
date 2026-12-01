import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	NIGHT_SHIFT_KEY,
	SLEEP_SETTINGS_KEY,
	applyPreset,
	initNightShift,
	selectBand,
	setBeatHz,
	setEntrainmentMode,
	setNightShift,
	setTimerMinutes,
	setWaveEngineForTesting,
	sleepState,
	startPlayback,
	stopPlayback,
	toggleNightShift
} from './sleep.svelte.js';

function createFakeEngine() {
	return {
		isRunning: false,
		start: vi.fn(async function () {
			this.isRunning = true;
		}),
		stop: vi.fn(function () {
			this.isRunning = false;
		}),
		update: vi.fn(),
		scheduleSleepFade: vi.fn(),
		dispose: vi.fn()
	};
}

describe('sleep store', () => {
	/** @type {ReturnType<typeof createFakeEngine>} */
	let fakeEngine;

	beforeEach(() => {
		localStorage.clear();
		delete document.documentElement.dataset.nightShift;
		fakeEngine = createFakeEngine();
		setWaveEngineForTesting(/** @type {any} */ (fakeEngine));
	});

	afterEach(() => {
		stopPlayback(0.05);
		vi.useRealTimers();
	});

	it('defaults to Red-Shift off on <html> and remembers the last setting', () => {
		initNightShift();
		expect(sleepState.nightShift).toBe('midnight');
		expect(document.documentElement.dataset.nightShift).toBeUndefined();
		expect(localStorage.getItem(NIGHT_SHIFT_KEY)).toBeNull();

		toggleNightShift();
		expect(sleepState.nightShift).toBe('red');
		expect(document.documentElement.dataset.nightShift).toBe('red');
		expect(localStorage.getItem(NIGHT_SHIFT_KEY)).toBe('red');

		// Simulate a fresh page load remembering Red-Shift on.
		delete document.documentElement.dataset.nightShift;
		initNightShift();
		expect(sleepState.nightShift).toBe('red');
		expect(document.documentElement.dataset.nightShift).toBe('red');

		toggleNightShift();
		expect(sleepState.nightShift).toBe('midnight');
		expect(document.documentElement.dataset.nightShift).toBeUndefined();
		expect(localStorage.getItem(NIGHT_SHIFT_KEY)).toBe('midnight');

		// Simulate a fresh page load remembering Red-Shift off.
		document.documentElement.dataset.nightShift = 'red';
		initNightShift();
		expect(sleepState.nightShift).toBe('midnight');
		expect(document.documentElement.dataset.nightShift).toBeUndefined();

		setNightShift('red');
		expect(sleepState.nightShift).toBe('red');
		expect(localStorage.getItem(NIGHT_SHIFT_KEY)).toBe('red');
		setNightShift('midnight');
		expect(sleepState.nightShift).toBe('midnight');
		expect(localStorage.getItem(NIGHT_SHIFT_KEY)).toBe('midnight');
	});

	it('switches bands, presets, and entrainment modes and updates the engine', () => {
		selectBand('theta');
		expect(sleepState.beatHz).toBe(6.0);
		expect(sleepState.carrierHz).toBe(250);
		expect(fakeEngine.update).toHaveBeenCalledWith({ beatHz: 6.0, carrierHz: 250 });

		setEntrainmentMode('isochronic');
		expect(sleepState.mode).toBe('isochronic');
		expect(fakeEngine.update).toHaveBeenCalledWith({ mode: 'isochronic' });

		applyPreset('clinical-delta-3hz');
		expect(sleepState.activePresetId).toBe('clinical-delta-3hz');
		expect(sleepState.beatHz).toBe(3.0);

		setBeatHz(10.5);
		expect(sleepState.activePresetId).toBeNull();
		expect(sleepState.beatHz).toBe(10.5);

		const saved = JSON.parse(localStorage.getItem(SLEEP_SETTINGS_KEY) || '{}');
		expect(saved.beatHz).toBe(10.5);
		expect(saved.mode).toBe('isochronic');
	});

	it('counts down the sleep timer, triggers a smooth fade, and stops cleanly', async () => {
		vi.useFakeTimers();
		setTimerMinutes(15);
		await startPlayback();

		expect(sleepState.playing).toBe(true);
		expect(sleepState.remainingSec).toBe(900);

		// Advance to 25 seconds remaining (inside the 30s fade-out window).
		vi.advanceTimersByTime(875_000);
		expect(sleepState.fadingOut).toBe(true);
		expect(fakeEngine.scheduleSleepFade).toHaveBeenCalledOnce();

		// Finish remaining countdown.
		vi.advanceTimersByTime(25_000);
		expect(sleepState.playing).toBe(false);
		expect(sleepState.fadingOut).toBe(false);
		expect(fakeEngine.stop).toHaveBeenCalled();
	});
});
