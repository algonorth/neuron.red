import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import SleepStudio from './SleepStudio.svelte';
import {
	DEFAULT_SLEEP_SETTINGS,
	SLEEP_SETTINGS_KEY,
	resetSleepSettings,
	setWaveEngineForTesting,
	sleepState,
	startPlayback,
	stopPlayback,
	wakeScreen
} from '#lib/stores/sleep.svelte.js';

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
		getLiveSignalSnapshot: vi.fn(() => null),
		dispose: vi.fn()
	};
}

describe('SleepStudio', () => {
	/** @type {ReturnType<typeof createFakeEngine>} */
	let fakeEngine;

	beforeEach(() => {
		localStorage.clear();
		wakeScreen();
		fakeEngine = createFakeEngine();
		setWaveEngineForTesting(/** @type {any} */ (fakeEngine));
		resetSleepSettings();
	});

	afterEach(() => {
		stopPlayback(0.05);
		wakeScreen();
	});

	it('keeps audio playing on Space while dimmed and manages veil focus cleanly', async () => {
		render(SleepStudio);

		await startPlayback();
		expect(sleepState.playing).toBe(true);

		const dimButton = screen.getByRole('button', { name: 'Dim' });
		await fireEvent.click(dimButton);
		await tick();

		expect(sleepState.dimmed).toBe(true);
		const veilButton = screen.getByRole('button', {
			name: /Screen dimmed\. Tap anywhere or press Escape to brighten\./i
		});
		expect(document.activeElement).toBe(veilButton);

		// Pressing Space while dimmed must NOT pause audio in the dark.
		await fireEvent.keyDown(window, { code: 'Space', key: ' ' });
		expect(sleepState.playing).toBe(true);

		// Pressing Escape wakes the screen and returns focus to the Dim button.
		await fireEvent.keyDown(window, { key: 'Escape' });
		await tick();
		expect(sleepState.dimmed).toBe(false);
		expect(document.activeElement).toBe(dimButton);
	});

	it('exposes accessible play/pause labeling and native radio session selection', async () => {
		render(SleepStudio);

		const playBtn = screen.getByRole('button', { name: 'Play sleep waves' });
		expect(playBtn.getAttribute('aria-pressed')).toBeNull();
		expect(playBtn.getAttribute('aria-keyshortcuts')).toBe('Space');

		const alphaRadio = screen.getByRole('radio', { name: /Alpha Unwind/i });
		await fireEvent.click(alphaRadio);
		expect(sleepState.activePresetId).toBe('evening-unwind');
		expect(sleepState.beatHz).toBe(10.0);
	});

	it('resets customized settings back to factory defaults via the reset button', async () => {
		render(SleepStudio);

		const resetBtn = /** @type {HTMLButtonElement} */ (
			screen.getByRole('button', { name: /Reset to defaults/i })
		);
		expect(resetBtn.disabled).toBe(true);

		const betaRadio = screen.getByRole('radio', { name: /Low Beta Focus/i });
		await fireEvent.click(betaRadio);
		await tick();

		expect(sleepState.activePresetId).toBe('calm-focus');
		expect(localStorage.getItem(SLEEP_SETTINGS_KEY)).not.toBeNull();
		expect(resetBtn.disabled).toBe(false);

		await fireEvent.click(resetBtn);
		await tick();

		expect(sleepState.activePresetId).toBe(DEFAULT_SLEEP_SETTINGS.activePresetId);
		expect(sleepState.beatHz).toBe(DEFAULT_SLEEP_SETTINGS.beatHz);
		expect(sleepState.carrierHz).toBe(DEFAULT_SLEEP_SETTINGS.carrierHz);
		expect(sleepState.mode).toBe(DEFAULT_SLEEP_SETTINGS.mode);
		expect(sleepState.volume).toBe(DEFAULT_SLEEP_SETTINGS.volume);
		expect(sleepState.timerMinutes).toBe(DEFAULT_SLEEP_SETTINGS.timerMinutes);
		expect(localStorage.getItem(SLEEP_SETTINGS_KEY)).toBeNull();
		expect(resetBtn.disabled).toBe(true);
	});
});
