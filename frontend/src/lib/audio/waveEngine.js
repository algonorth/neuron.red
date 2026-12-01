import {
	clamp,
	clampBeatHz,
	clampCarrierHz,
	getBinauralFrequencies,
	getIsochronicTiming,
	volumeToGain
} from './presets.js';

/** @typedef {import('./presets.js').EntrainmentMode} EntrainmentMode */

/**
 * @typedef {Object} WaveEngineConfig
 * @property {EntrainmentMode} mode
 * @property {number} beatHz
 * @property {number} carrierHz
 * @property {number} volume
 * @property {number} noiseLevel
 */

/**
 * @typedef {Object} LiveSignalSnapshot
 * @property {number} sampleRate
 * @property {number} leftPeakHz
 * @property {number} rightPeakHz
 * @property {number} measuredBeatHz
 * @property {Float32Array} leftWave
 * @property {Float32Array} rightWave
 */

/**
 * Evaluate the exact raised-cosine (Hann) trapezoidal isochronic shaper function
 * for a triangle-LFO sample `x` in `[-1, 1]` and transition half-width `w` in `(0, 1)`.
 *
 * Properties:
 * - True 100% modulation depth: `0.0` for `x <= -w`, `1.0` for `x >= +w`.
 * - Exact 50.0% duty cycle: odd symmetry `f(-x) = 1 - f(x)` guarantees integral = 0.5.
 * - C1-continuous Hann ramp across `[-w, +w]` eliminates spectral click splatter.
 *
 * @param {number} x
 * @param {number} transitionWidth
 */
export function evaluateIsochronicShaper(x, transitionWidth) {
	const w = clamp(transitionWidth, 0.04, 0.92);
	if (x <= -w) return 0;
	if (x >= w) return 1;
	return 0.5 * (1 + Math.sin((Math.PI / 2) * (x / w)));
}

/**
 * Build a high-resolution WaveShaper lookup table for the triangle-LFO isochronic
 * envelope. Using 2048 samples gives <0.001 amplitude quantization error across
 * the raised-cosine transition.
 *
 * @param {number} beatHz
 * @param {number} [samples]
 * @returns {Float32Array<ArrayBuffer>}
 */
export function createIsochronicCurve(beatHz, samples = 2048) {
	const { transitionWidth } = getIsochronicTiming(beatHz);
	const curve = new Float32Array(new ArrayBuffer(samples * Float32Array.BYTES_PER_ELEMENT));
	for (let i = 0; i < samples; i++) {
		const x = (i / (samples - 1)) * 2 - 1;
		curve[i] = evaluateIsochronicShaper(x, transitionWidth);
	}
	return curve;
}

/**
 * Generate a seamlessly looping stereo brown-noise buffer (soft bedside warmth).
 *
 * @param {BaseAudioContext} ctx
 * @param {number} [durationSec]
 * @returns {AudioBuffer}
 */
function createBrownNoiseBuffer(ctx, durationSec = 6) {
	const sampleRate = ctx.sampleRate || 44100;
	const length = Math.max(1024, Math.floor(sampleRate * durationSec));
	const fadeSamples = Math.min(Math.floor(sampleRate * 0.25), Math.floor(length / 4));
	const buffer = ctx.createBuffer(2, length, sampleRate);

	for (let ch = 0; ch < 2; ch++) {
		const data = buffer.getChannelData(ch);
		const total = length + fadeSamples;
		const raw = new Float32Array(total);
		let last = 0;
		let peak = 0.001;
		for (let i = 0; i < total; i++) {
			const white = Math.random() * 2 - 1;
			last = (last + 0.02 * white) / 1.02;
			raw[i] = last;
			const abs = Math.abs(last);
			if (abs > peak) peak = abs;
		}
		const scale = 0.65 / peak;
		for (let i = 0; i < length; i++) {
			data[i] = raw[i] * scale;
		}
		for (let i = 0; i < fadeSamples; i++) {
			const t = i / fadeSamples;
			const fadeIn = Math.sin(t * Math.PI * 0.5);
			const fadeOut = Math.cos(t * Math.PI * 0.5);
			data[i] = data[i] * fadeIn + raw[length + i] * scale * fadeOut;
		}
	}
	return buffer;
}

/**
 * Enforce explicit 2-channel discrete routing on a stereo Web Audio node so
 * browsers never silently downmix binaural L/R channels into mono.
 *
 * @param {AudioNode} node
 */
function enforceDiscreteStereo(node) {
	try {
		node.channelCount = 2;
		node.channelCountMode = 'explicit';
		node.channelInterpretation = 'discrete';
	} catch {
		// Some mock AudioNodes in tests omit channel props.
	}
}

/**
 * Find the dominant sinusoidal frequency in a real-time FFT spectrum using
 * quadratic (parabolic) bin interpolation around the peak bin.
 *
 * @param {Float32Array} dbSpectrum
 * @param {number} sampleRate
 * @param {number} fftSize
 * @param {number} [minHz]
 * @param {number} [maxHz]
 */
function estimatePeakHzFromSpectrum(dbSpectrum, sampleRate, fftSize, minHz = 60, maxHz = 900) {
	const binHz = sampleRate / fftSize;
	const startBin = Math.max(1, Math.floor(minHz / binHz));
	const endBin = Math.min(dbSpectrum.length - 2, Math.ceil(maxHz / binHz));

	let peakBin = startBin;
	let peakVal = -Infinity;
	for (let i = startBin; i <= endBin; i++) {
		if (dbSpectrum[i] > peakVal) {
			peakVal = dbSpectrum[i];
			peakBin = i;
		}
	}
	if (!Number.isFinite(peakVal) || peakVal < -110) return 0;

	const prev = dbSpectrum[peakBin - 1];
	const curr = dbSpectrum[peakBin];
	const next = dbSpectrum[peakBin + 1];
	const denom = prev - 2 * curr + next;
	const offset = Math.abs(denom) > 1e-6 ? (0.5 * (prev - next)) / denom : 0;
	return (peakBin + clamp(offset, -0.5, 0.5)) * binHz;
}

/**
 * Research-grade procedural Web Audio synthesizer for binaural beats,
 * isochronic tones, and a soft brown-noise bedside bed.
 *
 * Key acoustic guarantees:
 * 1. Pure discrete stereo L/R isolation in Binaural mode (no stereo-linked
 *    compressor, no harmonic distortion, explicit 2-channel discrete routing).
 * 2. True 100%-depth, 50%-duty-cycle isochronic pulses with raised-cosine
 *    (Hann) rise/fall ramps driven by an audio-rate triangle LFO + shaper.
 * 3. Live dual-channel AnalyserNode taps on the pure wave bus (pre-noise)
 *    so the UI can inspect and verify the actual generated L/R frequencies.
 */
export class WaveEngine {
	/**
	 * @param {() => AudioContext} [createContext]
	 */
	constructor(createContext) {
		this._createContext =
			createContext ??
			(() => {
				const Ctor =
					window.AudioContext ||
					/** @type {typeof AudioContext} */ (
						/** @type {unknown} */ (
							/** @type {{ webkitAudioContext?: typeof AudioContext }} */ (window)
								.webkitAudioContext
						)
					);
				return new Ctor();
			});

		/** @type {AudioContext | null} */
		this._ctx = null;
		/** @type {boolean} */
		this._running = false;
		/** @type {ReturnType<typeof setTimeout> | null} */
		this._stopTimer = null;

		/** @type {OscillatorNode | null} */
		this._oscLeft = null;
		/** @type {OscillatorNode | null} */
		this._oscRight = null;
		/** @type {OscillatorNode | null} */
		this._oscIsoMain = null;
		/** @type {OscillatorNode | null} */
		this._oscLfo = null;
		/** @type {WaveShaperNode | null} */
		this._isoShaper = null;
		/** @type {AudioBufferSourceNode | null} */
		this._noiseSource = null;

		/** @type {GainNode | null} */
		this._binauralGain = null;
		/** @type {GainNode | null} */
		this._isoGain = null;
		/** @type {GainNode | null} */
		this._waveBusGain = null;
		/** @type {GainNode | null} */
		this._noiseGain = null;
		/** @type {GainNode | null} */
		this._masterGain = null;
		/** @type {GainNode | null} */
		this._envelopeGain = null;

		/** @type {AnalyserNode | null} */
		this._leftAnalyser = null;
		/** @type {AnalyserNode | null} */
		this._rightAnalyser = null;

		/** @type {WaveEngineConfig} */
		this._config = {
			mode: 'binaural',
			beatHz: 3.0,
			carrierHz: 250,
			volume: 0.55,
			noiseLevel: 0.14
		};
	}

	get isRunning() {
		return this._running;
	}

	get sampleRate() {
		return this._ctx?.sampleRate ?? 48000;
	}

	/**
	 * Start synthesis with a gentle fade-in. Must be called from a user gesture
	 * on browsers that gate AudioContext autoplay.
	 *
	 * @param {Partial<WaveEngineConfig>} [config]
	 * @param {number} [fadeInSec]
	 */
	async start(config = {}, fadeInSec = 0.7) {
		this._config = {
			mode: config.mode ?? this._config.mode,
			beatHz: clampBeatHz(config.beatHz ?? this._config.beatHz),
			carrierHz: clampCarrierHz(config.carrierHz ?? this._config.carrierHz),
			volume: clamp(config.volume ?? this._config.volume, 0, 1),
			noiseLevel: clamp(config.noiseLevel ?? this._config.noiseLevel, 0, 1)
		};

		if (this._stopTimer !== null) {
			clearTimeout(this._stopTimer);
			this._stopTimer = null;
		}

		if (!this._ctx || this._ctx.state === 'closed') {
			this._ctx = this._createContext();
		}
		if (this._ctx.state === 'suspended') {
			await this._ctx.resume();
		}

		if (!this._oscLeft) {
			this._buildGraph(this._ctx);
		} else {
			this._applyConfig(0.05);
		}

		const now = this._ctx.currentTime;
		const env = /** @type {GainNode} */ (this._envelopeGain).gain;
		env.cancelScheduledValues(now);
		env.setValueAtTime(Math.max(0.0001, env.value), now);
		env.linearRampToValueAtTime(1, now + Math.max(0.05, fadeInSec));

		this._running = true;
	}

	/**
	 * Fade out gently and tear down active oscillators.
	 *
	 * @param {number} [fadeOutSec]
	 */
	stop(fadeOutSec = 0.5) {
		if (!this._ctx || !this._envelopeGain) {
			this._running = false;
			return;
		}

		if (this._stopTimer !== null) {
			clearTimeout(this._stopTimer);
			this._stopTimer = null;
		}

		const now = this._ctx.currentTime;
		const duration = Math.max(0.05, fadeOutSec);
		const env = this._envelopeGain.gain;
		env.cancelScheduledValues(now);
		env.setValueAtTime(Math.max(0.0001, env.value), now);
		env.linearRampToValueAtTime(0.0001, now + duration);

		this._running = false;

		this._stopTimer = setTimeout(
			() => {
				this._stopTimer = null;
				if (!this._running) {
					this._teardownNodes();
					if (this._ctx && this._ctx.state === 'running') {
						void this._ctx.suspend().catch(() => {});
					}
				}
			},
			Math.ceil(duration * 1000) + 60
		);
	}

	/**
	 * Schedule a slow linear fade-out for the final stretch of a sleep timer.
	 *
	 * @param {number} durationSec
	 */
	scheduleSleepFade(durationSec) {
		if (!this._ctx || !this._envelopeGain || !this._running) return;
		const now = this._ctx.currentTime;
		const env = this._envelopeGain.gain;
		env.cancelScheduledValues(now);
		env.setValueAtTime(Math.max(0.0001, env.value), now);
		env.linearRampToValueAtTime(0.0001, now + Math.max(0.5, durationSec));
	}

	/**
	 * Update one or more live parameters smoothly while playing.
	 *
	 * @param {Partial<WaveEngineConfig>} patch
	 */
	update(patch) {
		const beatChanged = patch.beatHz !== undefined;
		if (patch.mode !== undefined) this._config.mode = patch.mode;
		if (patch.beatHz !== undefined) this._config.beatHz = clampBeatHz(patch.beatHz);
		if (patch.carrierHz !== undefined) this._config.carrierHz = clampCarrierHz(patch.carrierHz);
		if (patch.volume !== undefined) this._config.volume = clamp(patch.volume, 0, 1);
		if (patch.noiseLevel !== undefined) this._config.noiseLevel = clamp(patch.noiseLevel, 0, 1);

		if (this._ctx && this._oscLeft) {
			if (beatChanged && this._isoShaper) {
				this._isoShaper.curve = createIsochronicCurve(this._config.beatHz, 2048);
			}
			this._applyConfig(0.05);
		}
	}

	/**
	 * Sample the live Left and Right pure wave channels directly from the
	 * AudioContext's AnalyserNodes to verify real-time frequency & waveform output.
	 *
	 * @returns {LiveSignalSnapshot | null}
	 */
	getLiveSignalSnapshot() {
		if (!this._ctx || !this._running || !this._leftAnalyser || !this._rightAnalyser) {
			return null;
		}
		const fftSize = this._leftAnalyser.fftSize;
		const binCount = this._leftAnalyser.frequencyBinCount;

		const leftFreq = new Float32Array(binCount);
		const rightFreq = new Float32Array(binCount);
		const leftWave = new Float32Array(256);
		const rightWave = new Float32Array(256);

		this._leftAnalyser.getFloatFrequencyData(leftFreq);
		this._rightAnalyser.getFloatFrequencyData(rightFreq);
		this._leftAnalyser.getFloatTimeDomainData(leftWave);
		this._rightAnalyser.getFloatTimeDomainData(rightWave);

		const leftPeakHz = estimatePeakHzFromSpectrum(leftFreq, this._ctx.sampleRate, fftSize);
		const rightPeakHz = estimatePeakHzFromSpectrum(rightFreq, this._ctx.sampleRate, fftSize);

		return {
			sampleRate: this._ctx.sampleRate,
			leftPeakHz,
			rightPeakHz,
			measuredBeatHz: Math.abs(rightPeakHz - leftPeakHz),
			leftWave,
			rightWave
		};
	}

	/** Release all Web Audio resources permanently. */
	dispose() {
		if (this._stopTimer !== null) {
			clearTimeout(this._stopTimer);
			this._stopTimer = null;
		}
		this._running = false;
		this._teardownNodes();
		if (this._ctx && this._ctx.state !== 'closed') {
			void this._ctx.close().catch(() => {});
		}
		this._ctx = null;
	}

	/** @param {AudioContext} ctx */
	_buildGraph(ctx) {
		const now = ctx.currentTime;
		const { leftHz, rightHz } = getBinauralFrequencies(this._config.carrierHz, this._config.beatHz);

		// Pure discrete stereo wave bus (no linked compressor, no harmonic distortion).
		const waveBusGain = ctx.createGain();
		waveBusGain.gain.setValueAtTime(1, now);
		enforceDiscreteStereo(waveBusGain);

		const masterGain = ctx.createGain();
		masterGain.gain.setValueAtTime(volumeToGain(this._config.volume), now);
		enforceDiscreteStereo(masterGain);

		const envelopeGain = ctx.createGain();
		envelopeGain.gain.setValueAtTime(0.0001, now);
		enforceDiscreteStereo(envelopeGain);

		waveBusGain.connect(masterGain);
		masterGain.connect(envelopeGain);
		envelopeGain.connect(ctx.destination);

		// Optional live verification analysers tapped directly off the pure stereo wave bus.
		if (
			typeof ctx.createChannelSplitter === 'function' &&
			typeof ctx.createAnalyser === 'function'
		) {
			const splitter = ctx.createChannelSplitter(2);
			const leftAnalyser = ctx.createAnalyser();
			const rightAnalyser = ctx.createAnalyser();
			leftAnalyser.fftSize = 16384;
			rightAnalyser.fftSize = 16384;
			leftAnalyser.smoothingTimeConstant = 0.25;
			rightAnalyser.smoothingTimeConstant = 0.25;

			waveBusGain.connect(splitter);
			splitter.connect(leftAnalyser, 0);
			splitter.connect(rightAnalyser, 1);

			this._leftAnalyser = leftAnalyser;
			this._rightAnalyser = rightAnalyser;
		}

		// --- Branch 1: Pure Binaural Beats (discrete L/R sine oscillators) ---
		const oscLeft = ctx.createOscillator();
		const oscRight = ctx.createOscillator();
		oscLeft.type = 'sine';
		oscRight.type = 'sine';
		oscLeft.frequency.setValueAtTime(leftHz, now);
		oscRight.frequency.setValueAtTime(rightHz, now);

		const merger = ctx.createChannelMerger(2);
		oscLeft.connect(merger, 0, 0);
		oscRight.connect(merger, 0, 1);

		const binauralGain = ctx.createGain();
		binauralGain.gain.setValueAtTime(this._config.mode === 'binaural' ? 1 : 0, now);
		enforceDiscreteStereo(binauralGain);
		merger.connect(binauralGain);
		binauralGain.connect(waveBusGain);

		// --- Branch 2: Study-Grade Isochronic Tones ---
		// Single pure sine carrier modulated by a 100%-depth, 50%-duty-cycle
		// raised-cosine trapezoidal envelope (audio-rate triangle LFO -> WaveShaper).
		const oscIsoMain = ctx.createOscillator();
		oscIsoMain.type = 'sine';
		oscIsoMain.frequency.setValueAtTime(this._config.carrierHz, now);

		const isoPulseGain = ctx.createGain();
		isoPulseGain.gain.setValueAtTime(0, now);

		const oscLfo = ctx.createOscillator();
		oscLfo.type = 'triangle';
		oscLfo.frequency.setValueAtTime(this._config.beatHz, now);

		const isoShaper = ctx.createWaveShaper();
		isoShaper.curve = createIsochronicCurve(this._config.beatHz, 2048);
		isoShaper.oversample = '4x';

		oscLfo.connect(isoShaper);
		isoShaper.connect(isoPulseGain.gain);
		oscIsoMain.connect(isoPulseGain);

		// Feed identical pulsed tone to both L and R channels cleanly.
		const isoMerger = ctx.createChannelMerger(2);
		isoPulseGain.connect(isoMerger, 0, 0);
		isoPulseGain.connect(isoMerger, 0, 1);

		const isoGain = ctx.createGain();
		isoGain.gain.setValueAtTime(this._config.mode === 'isochronic' ? 0.9 : 0, now);
		enforceDiscreteStereo(isoGain);
		isoMerger.connect(isoGain);
		isoGain.connect(waveBusGain);

		// --- Branch 3: Soft Brown Noise Bedside Floor (independent of pure wave bus) ---
		const noiseSource = ctx.createBufferSource();
		noiseSource.buffer = createBrownNoiseBuffer(ctx, 6);
		noiseSource.loop = true;

		const noiseFilter = ctx.createBiquadFilter();
		noiseFilter.type = 'lowpass';
		noiseFilter.frequency.setValueAtTime(340, now);
		noiseFilter.Q.setValueAtTime(0.5, now);

		const noiseGain = ctx.createGain();
		noiseGain.gain.setValueAtTime(this._noiseToGain(this._config.noiseLevel), now);

		noiseSource.connect(noiseFilter);
		noiseFilter.connect(noiseGain);
		noiseGain.connect(masterGain);

		// Start all sources synchronized.
		oscLeft.start(now);
		oscRight.start(now);
		oscIsoMain.start(now);
		oscLfo.start(now);
		noiseSource.start(now);

		this._oscLeft = oscLeft;
		this._oscRight = oscRight;
		this._oscIsoMain = oscIsoMain;
		this._oscLfo = oscLfo;
		this._isoShaper = isoShaper;
		this._noiseSource = noiseSource;
		this._binauralGain = binauralGain;
		this._isoGain = isoGain;
		this._waveBusGain = waveBusGain;
		this._noiseGain = noiseGain;
		this._masterGain = masterGain;
		this._envelopeGain = envelopeGain;
	}

	/** @param {number} level */
	_noiseToGain(level) {
		const clamped = clamp(level, 0, 1);
		return Math.pow(clamped, 1.5) * 0.6;
	}

	/** @param {number} timeConstant */
	_applyConfig(timeConstant) {
		if (!this._ctx) return;
		const now = this._ctx.currentTime;
		const { leftHz, rightHz } = getBinauralFrequencies(this._config.carrierHz, this._config.beatHz);

		this._oscLeft?.frequency.setTargetAtTime(leftHz, now, timeConstant);
		this._oscRight?.frequency.setTargetAtTime(rightHz, now, timeConstant);
		this._oscIsoMain?.frequency.setTargetAtTime(this._config.carrierHz, now, timeConstant);
		this._oscLfo?.frequency.setTargetAtTime(this._config.beatHz, now, timeConstant);

		const isBinaural = this._config.mode === 'binaural';
		this._binauralGain?.gain.setTargetAtTime(isBinaural ? 1 : 0, now, 0.12);
		this._isoGain?.gain.setTargetAtTime(isBinaural ? 0 : 0.9, now, 0.12);

		this._masterGain?.gain.setTargetAtTime(volumeToGain(this._config.volume), now, timeConstant);
		this._noiseGain?.gain.setTargetAtTime(
			this._noiseToGain(this._config.noiseLevel),
			now,
			timeConstant
		);
	}

	_teardownNodes() {
		const sources = [
			this._oscLeft,
			this._oscRight,
			this._oscIsoMain,
			this._oscLfo,
			this._noiseSource
		];
		for (const node of sources) {
			if (!node) continue;
			try {
				node.stop();
			} catch {
				// Already stopped.
			}
			try {
				node.disconnect();
			} catch {
				// Already disconnected.
			}
		}

		const others = [
			this._isoShaper,
			this._binauralGain,
			this._isoGain,
			this._waveBusGain,
			this._noiseGain,
			this._masterGain,
			this._envelopeGain,
			this._leftAnalyser,
			this._rightAnalyser
		];
		for (const node of others) {
			try {
				node?.disconnect();
			} catch {
				// Already disconnected.
			}
		}

		this._oscLeft = null;
		this._oscRight = null;
		this._oscIsoMain = null;
		this._oscLfo = null;
		this._isoShaper = null;
		this._noiseSource = null;
		this._binauralGain = null;
		this._isoGain = null;
		this._waveBusGain = null;
		this._noiseGain = null;
		this._masterGain = null;
		this._envelopeGain = null;
		this._leftAnalyser = null;
		this._rightAnalyser = null;
	}
}
