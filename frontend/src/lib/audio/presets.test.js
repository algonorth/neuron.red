import { describe, expect, it } from 'vitest';
import {
	BEAT_SLIDER_MAX,
	MAX_MASTER_GAIN,
	MIN_BEAT_HZ,
	TIMER_OPTIONS,
	WAVE_PRESETS,
	beatHzToSliderPos,
	clampBeatHz,
	clampCarrierHz,
	formatChannelHz,
	formatRemaining,
	formatTimerLong,
	formatTimerOption,
	getBandForHz,
	getBinauralFrequencies,
	getIsochronicTiming,
	getWavePeriodMs,
	isOptimalBinauralCarrier,
	sliderPosToBeatHz,
	volumeToGain
} from './presets.js';

describe('brainwave band classification', () => {
	it('maps frequencies across Sub-Delta, Delta, Theta, Alpha, and Beta boundaries', () => {
		expect(getBandForHz(0.1).id).toBe('delta');
		expect(getBandForHz(0.5).id).toBe('delta');
		expect(getBandForHz(2.0).id).toBe('delta');
		expect(getBandForHz(4.0).id).toBe('delta');
		expect(getBandForHz(4.1).id).toBe('theta');
		expect(getBandForHz(8.0).id).toBe('theta');
		expect(getBandForHz(8.1).id).toBe('alpha');
		expect(getBandForHz(13.0).id).toBe('alpha');
		expect(getBandForHz(13.1).id).toBe('beta');
		expect(getBandForHz(30.0).id).toBe('beta');
	});

	it('clamps out-of-range beat and carrier frequencies within psychoacoustic limits', () => {
		expect(MIN_BEAT_HZ).toBe(0.1);
		expect(clampBeatHz(0)).toBe(0.1);
		expect(clampBeatHz(50)).toBe(30);
		expect(clampBeatHz(2.34)).toBe(2.3);
		expect(clampCarrierHz(20)).toBe(100);
		expect(clampCarrierHz(999)).toBe(500);
		expect(isOptimalBinauralCarrier(250)).toBe(true);
		expect(isOptimalBinauralCarrier(150)).toBe(false);
	});

	it('orders the 6 sleep presets from deepest (0.5 Hz) to lightest (10.0 Hz) without 15 Hz beta', () => {
		expect(WAVE_PRESETS.map((p) => p.beatHz)).toEqual([0.5, 1.0, 2.0, 3.0, 6.0, 10.0]);
	});
});

describe('getBinauralFrequencies', () => {
	it('reproduces Jirakittayakorn & Wongsawat (2018) 3 Hz / 250 Hz split exactly', () => {
		const { leftHz, rightHz, beatHz, periodMs } = getBinauralFrequencies(250, 3.0);
		expect(leftHz).toBeCloseTo(248.5, 5);
		expect(rightHz).toBeCloseTo(251.5, 5);
		expect(beatHz).toBeCloseTo(3.0, 5);
		expect(periodMs).toBeCloseTo(333.333, 2);
	});

	it('formats sub-1 Hz stereo splits with two decimals when needed', () => {
		const sub = getBinauralFrequencies(200, 0.1);
		expect(sub.leftHz).toBeCloseTo(199.95, 5);
		expect(sub.rightHz).toBeCloseTo(200.05, 5);
		expect(formatChannelHz(sub.leftHz)).toBe('199.95');
		expect(formatChannelHz(sub.rightHz)).toBe('200.05');
		expect(formatChannelHz(248.5)).toBe('248.5');
	});

	it('preserves exact beat difference at high Beta frequencies', () => {
		const { leftHz, rightHz, beatHz } = getBinauralFrequencies(100, 30.0);
		expect(leftHz).toBeGreaterThanOrEqual(50);
		expect(rightHz - leftHz).toBeCloseTo(30.0, 5);
		expect(beatHz).toBeCloseTo(30.0, 5);
	});
});

describe('getIsochronicTiming', () => {
	it('computes symmetric 50% duty timing and smooth Hann ramp durations', () => {
		const delta = getIsochronicTiming(2.0);
		expect(delta.periodMs).toBeCloseTo(500, 5);
		expect(delta.rampMs).toBeCloseTo(30, 1);
		expect(delta.plateauMs).toBeCloseTo(delta.silenceMs, 5);

		const beta = getIsochronicTiming(30.0);
		expect(beta.periodMs).toBeCloseTo(33.333, 2);
		expect(beta.rampMs).toBeLessThanOrEqual(beta.periodMs * 0.35 + 0.1);
		expect(getWavePeriodMs(1.0)).toBe(1000);
	});
});

describe('volume and timer helpers', () => {
	it('applies a smooth perceptual curve bounded by MAX_MASTER_GAIN', () => {
		expect(volumeToGain(0)).toBe(0);
		expect(volumeToGain(1)).toBeCloseTo(MAX_MASTER_GAIN, 5);
		expect(volumeToGain(0.5)).toBeLessThan(MAX_MASTER_GAIN * 0.5);
	});

	it('formats countdown timers and supports sleep timers up to 8 hours', () => {
		expect(TIMER_OPTIONS).toContain(360);
		expect(TIMER_OPTIONS).toContain(480);
		expect(Math.max(...TIMER_OPTIONS)).toBe(480);
		expect(formatTimerOption(0)).toBe('∞ Off');
		expect(formatTimerOption(45)).toBe('45m');
		expect(formatTimerOption(60)).toBe('1h');
		expect(formatTimerOption(90)).toBe('1.5h');
		expect(formatTimerOption(360)).toBe('6h');
		expect(formatTimerOption(480)).toBe('8h');
		expect(formatTimerLong(0)).toBe('No timer');
		expect(formatTimerLong(15)).toBe('15 min');
		expect(formatTimerLong(60)).toBe('1 hour');
		expect(formatTimerLong(90)).toBe('1.5 hours');
		expect(formatTimerLong(480)).toBe('8 hours');
		expect(formatRemaining(0)).toBe('00:00');
		expect(formatRemaining(65)).toBe('01:05');
		expect(formatRemaining(3661)).toBe('1:01:01');
		expect(formatRemaining(21600)).toBe('6:00:00');
		expect(formatRemaining(28800)).toBe('8:00:00');
	});
});

describe('band-segmented beat frequency slider mapping', () => {
	it('places band boundaries at exact 0%, 25%, 50%, 75%, and 100% track positions', () => {
		expect(beatHzToSliderPos(0.1)).toBe(0);
		expect(beatHzToSliderPos(4.0)).toBe(250);
		expect(beatHzToSliderPos(8.0)).toBe(500);
		expect(beatHzToSliderPos(13.0)).toBe(750);
		expect(beatHzToSliderPos(30.0)).toBe(BEAT_SLIDER_MAX);
	});

	it('round-trips every key sleep frequency and boundary cleanly', () => {
		for (const hz of [0.1, 0.5, 1.0, 2.0, 3.0, 4.0, 6.0, 8.0, 10.0, 13.0, 15.0, 20.0, 30.0]) {
			const pos = beatHzToSliderPos(hz);
			expect(sliderPosToBeatHz(pos)).toBe(hz);
		}
	});
});
