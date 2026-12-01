import { afterEach, describe, expect, it, vi } from 'vitest';
import { WaveEngine, createIsochronicCurve, evaluateIsochronicShaper } from './waveEngine.js';

function createMockParam(initial = 0) {
	return {
		value: initial,
		setValueAtTime: vi.fn(function (/** @type {number} */ v) {
			this.value = v;
		}),
		setTargetAtTime: vi.fn(function (/** @type {number} */ v) {
			this.value = v;
		}),
		linearRampToValueAtTime: vi.fn(function (/** @type {number} */ v) {
			this.value = v;
		}),
		cancelScheduledValues: vi.fn()
	};
}

function createMockAudioContext() {
	/** @type {any[]} */
	const oscillators = [];
	/** @type {any[]} */
	const gains = [];
	/** @type {any[]} */
	const shapers = [];
	/** @type {any[]} */
	const bufferSources = [];

	const ctx = {
		state: 'suspended',
		currentTime: 10,
		sampleRate: 48000,
		destination: { kind: 'destination' },
		resume: vi.fn(async () => {
			ctx.state = 'running';
		}),
		suspend: vi.fn(async () => {
			ctx.state = 'suspended';
		}),
		close: vi.fn(async () => {
			ctx.state = 'closed';
		}),
		createOscillator: vi.fn(() => {
			const osc = {
				type: 'sine',
				frequency: createMockParam(440),
				connect: vi.fn(),
				disconnect: vi.fn(),
				start: vi.fn(),
				stop: vi.fn()
			};
			oscillators.push(osc);
			return osc;
		}),
		createGain: vi.fn(() => {
			const node = {
				gain: createMockParam(1),
				channelCount: 2,
				channelCountMode: 'max',
				channelInterpretation: 'speakers',
				connect: vi.fn(),
				disconnect: vi.fn()
			};
			gains.push(node);
			return node;
		}),
		createBiquadFilter: vi.fn(() => ({
			type: 'lowpass',
			frequency: createMockParam(1000),
			Q: createMockParam(1),
			connect: vi.fn(),
			disconnect: vi.fn()
		})),
		createChannelMerger: vi.fn(() => ({
			connect: vi.fn(),
			disconnect: vi.fn()
		})),
		createChannelSplitter: vi.fn(() => ({
			connect: vi.fn(),
			disconnect: vi.fn()
		})),
		createAnalyser: vi.fn(() => ({
			fftSize: 2048,
			frequencyBinCount: 1024,
			smoothingTimeConstant: 0.8,
			connect: vi.fn(),
			disconnect: vi.fn(),
			getFloatFrequencyData: vi.fn(),
			getFloatTimeDomainData: vi.fn()
		})),
		createWaveShaper: vi.fn(() => {
			const node = {
				curve: null,
				oversample: 'none',
				connect: vi.fn(),
				disconnect: vi.fn()
			};
			shapers.push(node);
			return node;
		}),
		createBuffer: vi.fn((channels, length) => {
			const arrays = Array.from({ length: channels }, () => new Float32Array(length));
			return {
				getChannelData: (/** @type {number} */ ch) => arrays[ch]
			};
		}),
		createBufferSource: vi.fn(() => {
			const src = {
				buffer: null,
				loop: false,
				connect: vi.fn(),
				disconnect: vi.fn(),
				start: vi.fn(),
				stop: vi.fn()
			};
			bufferSources.push(src);
			return src;
		})
	};

	return { ctx, oscillators, gains, shapers, bufferSources };
}

afterEach(() => {
	vi.useRealTimers();
});

describe('createIsochronicCurve & evaluateIsochronicShaper', () => {
	it('produces true 0..1 modulation depth with exact odd symmetry (50% duty cycle)', () => {
		const curve = createIsochronicCurve(3.0, 2048);
		expect(curve.length).toBe(2048);
		expect(curve[0]).toBe(0);
		expect(curve[curve.length - 1]).toBe(1);

		// Odd symmetry around midpoint guarantees exact 50.0% duty cycle.
		for (let i = 0; i < 64; i++) {
			expect(curve[i] + curve[curve.length - 1 - i]).toBeCloseTo(1, 4);
		}
		expect(evaluateIsochronicShaper(0, 0.2)).toBeCloseTo(0.5, 6);
	});
});

describe('WaveEngine', () => {
	it('builds discrete stereo binaural and triangle-LFO isochronic branches cleanly', async () => {
		const { ctx, oscillators, gains, shapers, bufferSources } = createMockAudioContext();
		const engine = new WaveEngine(() => /** @type {any} */ (ctx));

		await engine.start({
			mode: 'binaural',
			beatHz: 3.0,
			carrierHz: 250,
			volume: 0.6,
			noiseLevel: 0.14
		});

		expect(engine.isRunning).toBe(true);
		expect(ctx.resume).toHaveBeenCalledOnce();
		// oscLeft, oscRight, oscIsoMain, oscLfo (triangle)
		expect(oscillators).toHaveLength(4);
		expect(oscillators[0].type).toBe('sine');
		expect(oscillators[0].frequency.value).toBeCloseTo(248.5, 4);
		expect(oscillators[1].type).toBe('sine');
		expect(oscillators[1].frequency.value).toBeCloseTo(251.5, 4);
		expect(oscillators[3].type).toBe('triangle');
		expect(oscillators[3].frequency.value).toBeCloseTo(3.0, 4);
		expect(shapers[0].oversample).toBe('4x');

		// Discrete stereo isolation enforced on waveBus, master, envelope, binaural, isoGain.
		expect(gains[0].channelInterpretation).toBe('discrete');
		expect(gains[0].channelCountMode).toBe('explicit');
		expect(gains[3].channelInterpretation).toBe('discrete');

		expect(bufferSources).toHaveLength(1);
		expect(bufferSources[0].loop).toBe(true);

		engine.dispose();
	});

	it('crossfades smoothly and updates isochronic shaper curve when beatHz changes', async () => {
		const { ctx, oscillators, gains, shapers } = createMockAudioContext();
		const engine = new WaveEngine(() => /** @type {any} */ (ctx));

		await engine.start({ mode: 'binaural', beatHz: 3.0, carrierHz: 250 });
		const initialCurve = shapers[0].curve;

		// gains: [0] waveBus, [1] master, [2] envelope, [3] binaural, [4] isoPulse, [5] isoGain, [6] noise
		expect(gains[3].gain.value).toBe(1);
		expect(gains[5].gain.value).toBe(0);

		engine.update({ mode: 'isochronic', beatHz: 10.0, carrierHz: 300 });
		expect(gains[3].gain.setTargetAtTime).toHaveBeenCalledWith(0, 10, 0.12);
		expect(gains[5].gain.setTargetAtTime).toHaveBeenCalledWith(0.9, 10, 0.12);
		expect(oscillators[3].frequency.setTargetAtTime).toHaveBeenCalledWith(10.0, 10, 0.05);
		expect(oscillators[2].frequency.setTargetAtTime).toHaveBeenCalledWith(300, 10, 0.05);
		expect(shapers[0].curve).not.toBe(initialCurve);

		engine.dispose();
	});

	it('fades out and tears down nodes on stop()', async () => {
		vi.useFakeTimers();
		const { ctx, oscillators } = createMockAudioContext();
		const engine = new WaveEngine(() => /** @type {any} */ (ctx));

		await engine.start({ mode: 'binaural', beatHz: 3.0, carrierHz: 250 });
		engine.stop(0.2);

		expect(engine.isRunning).toBe(false);
		vi.advanceTimersByTime(300);

		expect(oscillators[0].stop).toHaveBeenCalledOnce();
		expect(ctx.suspend).toHaveBeenCalledOnce();

		engine.dispose();
	});
});
