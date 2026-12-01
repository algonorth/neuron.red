import { describe, expect, it } from 'vitest';
import { WAVE_PRESETS } from './presets.js';
import { verifyBinauralSignal, verifyIsochronicSignal } from './verification.js';

describe('acoustic DSP verification — binaural beats', () => {
	const testCases = [
		{ label: '0.1 Hz manual sub-delta floor', carrierHz: 200, beatHz: 0.1 },
		{ label: '0.5 Hz ultra-slow N3 (N3 lower bound)', carrierHz: 200, beatHz: 0.5 },
		{ label: '1.0 Hz deep slow-wave N3', carrierHz: 200, beatHz: 1.0 },
		{ label: '2.0 Hz AASM N3 upper bound', carrierHz: 220, beatHz: 2.0 },
		{ label: '3.0 Hz Jirakittayakorn & Wongsawat (2018) N3 study', carrierHz: 250, beatHz: 3.0 },
		{ label: '6.0 Hz N1 theta transition', carrierHz: 250, beatHz: 6.0 },
		{ label: '10.0 Hz occipital alpha unwind', carrierHz: 250, beatHz: 10.0 },
		{ label: '15.0 Hz low-beta focus', carrierHz: 300, beatHz: 15.0 },
		{ label: '30.0 Hz upper beta boundary', carrierHz: 400, beatHz: 30.0 }
	];

	for (const tc of testCases) {
		it(`generates exact binaural wavelengths for ${tc.label}`, () => {
			const result = verifyBinauralSignal({
				carrierHz: tc.carrierHz,
				beatHz: tc.beatHz,
				sampleRate: 48000,
				durationSec: 2
			});

			// Left & Right carrier accuracy < 0.01 Hz, beat difference accuracy < 0.01 Hz.
			expect(Math.abs(result.leftHzMeasured - result.leftHzExpected)).toBeLessThan(0.01);
			expect(Math.abs(result.rightHzMeasured - result.rightHzExpected)).toBeLessThan(0.01);
			expect(result.beatErrorHz).toBeLessThan(0.01);

			// Wave period (temporal wavelength) accuracy < 0.5%.
			expect(result.periodErrorMs / result.periodMsExpected).toBeLessThan(0.005);

			// Pure sine spectral purity (no 2x harmonic phantom beats).
			expect(result.secondHarmonicDb).toBeLessThan(-70);

			// Pure constant amplitude (zero AM crosstalk on individual ears).
			expect(result.amplitudeRipple).toBeLessThan(0.005);
		});
	}
});

describe('acoustic DSP verification — isochronic tones', () => {
	const testCases = [
		{ label: '0.1 Hz manual sub-delta', carrierHz: 200, beatHz: 0.1, sampleRate: 12000 },
		{ label: '0.5 Hz ultra-slow N3', carrierHz: 200, beatHz: 0.5, sampleRate: 24000 },
		{ label: '1.0 Hz deep N3 delta', carrierHz: 200, beatHz: 1.0, sampleRate: 24000 },
		{ label: '3.0 Hz clinical delta', carrierHz: 250, beatHz: 3.0, sampleRate: 24000 },
		{ label: '6.0 Hz theta', carrierHz: 250, beatHz: 6.0, sampleRate: 24000 },
		{ label: '10.0 Hz alpha', carrierHz: 250, beatHz: 10.0, sampleRate: 24000 },
		{ label: '15.0 Hz beta', carrierHz: 300, beatHz: 15.0, sampleRate: 24000 },
		{ label: '30.0 Hz high beta', carrierHz: 400, beatHz: 30.0, sampleRate: 24000 }
	];

	for (const tc of testCases) {
		it(`generates exact 100%-depth, 50%-duty isochronic wavelengths for ${tc.label}`, () => {
			const result = verifyIsochronicSignal({
				carrierHz: tc.carrierHz,
				beatHz: tc.beatHz,
				sampleRate: tc.sampleRate,
				durationSec: 2
			});

			// Carrier peak accuracy < 0.05 Hz.
			expect(Math.abs(result.carrierHzMeasured - result.carrierHzExpected)).toBeLessThan(0.05);

			// Measured pulse rate & period (wavelength) accuracy < 0.02 Hz and < 0.5%.
			expect(result.beatErrorHz).toBeLessThan(0.02);
			expect(result.periodErrorMs / result.periodMsExpected).toBeLessThan(0.005);

			// True 100% modulation depth (silence to full peak) for strong ASSR contrast.
			expect(result.modulationDepth).toBeGreaterThan(0.99);

			// Exact 50% duty cycle (+/- 1.5%).
			expect(result.dutyCycle).toBeGreaterThan(0.485);
			expect(result.dutyCycle).toBeLessThan(0.515);

			// Raised-cosine Hann ramps prevent click splatter (>55 dB suppression at +600 Hz).
			expect(result.splatterDb).toBeLessThan(-55);
		});
	}

	it('validates every built-in preset stays within Oster/Perrott optimal carrier bounds', () => {
		for (const preset of WAVE_PRESETS) {
			expect(preset.carrierHz).toBeGreaterThanOrEqual(200);
			expect(preset.carrierHz).toBeLessThanOrEqual(500);
			expect(preset.beatHz).toBeGreaterThanOrEqual(0.5);
			expect(preset.beatHz).toBeLessThanOrEqual(30);
		}
	});
});
