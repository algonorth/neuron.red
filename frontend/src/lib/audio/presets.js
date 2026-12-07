/**
 * Brainwave bands, research-backed sleep presets, and psychoacoustic math.
 *
 * References:
 * - AASM Manual for the Scoring of Sleep and Associated Events:
 *   Delta 0.5–4.0 Hz (N3 Slow-Wave Sleep specifically 0.5–2.0 Hz),
 *   Theta 4.0–8.0 Hz (N1 transition 4–7 Hz), Alpha 8.0–13.0 Hz, Beta 13.0–30.0 Hz.
 * - Oster (1973), Scientific American "Auditory Beats in the Brain":
 *   Binaural beats arise from brainstem phase-locking below ~1,000 Hz,
 *   requiring pure dichotic sine tones without stereo crosstalk.
 * - Licklider et al. (1950) & Perrott & Nelson (1969):
 *   Optimal binaural beat perception occurs with carrier frequencies around 200–500 Hz.
 * - Jirakittayakorn & Wongsawat (2018), Frontiers in Human Neuroscience:
 *   3 Hz delta binaural beat on a 250 Hz carrier (248.5 Hz L / 251.5 Hz R)
 *   shortened N3 slow-wave sleep latency and increased N3 duration.
 */

/** @typedef {'delta' | 'theta' | 'alpha' | 'beta'} BrainwaveBandId */
/** @typedef {'binaural' | 'isochronic'} EntrainmentMode */

/**
 * @typedef {Object} BrainwaveBand
 * @property {BrainwaveBandId} id
 * @property {string} name
 * @property {string} symbol
 * @property {number} minHz
 * @property {number} maxHz
 * @property {number} defaultHz
 * @property {number} defaultCarrierHz
 * @property {string} headline
 * @property {string} description
 * @property {string} studyNote
 * @property {number} breathInSec
 * @property {number} breathOutSec
 */

/**
 * @typedef {Object} WavePreset
 * @property {string} id
 * @property {string} name
 * @property {string} subtitle
 * @property {string} whenToUse
 * @property {BrainwaveBandId} band
 * @property {number} beatHz
 * @property {number} carrierHz
 * @property {number} noiseLevel
 * @property {string} reference
 */

export const MIN_BEAT_HZ = 0.1;
export const MAX_BEAT_HZ = 30.0;

/**
 * Piecewise-linear band stops for the beat frequency slider so each brainwave
 * band (Delta, Theta, Alpha, Beta) occupies an equal 25% segment of the track.
 */
export const BEAT_SLIDER_STOPS = [0.1, 4.0, 8.0, 13.0, 30.0];
export const BEAT_SLIDER_MAX = 1000;

/**
 * 100–500 Hz stays well below Oster's ~1,000 Hz phase-locking cutoff while
 * avoiding sub-100 Hz headphone/speaker roll-off and harmonic distortion.
 * 200–500 Hz is the peak binaural sensitivity window (Licklider 1950; Perrott & Nelson 1969).
 */
export const MIN_CARRIER_HZ = 100;
export const MAX_CARRIER_HZ = 500;
export const OPTIMAL_CARRIER_MIN_HZ = 200;
export const OPTIMAL_CARRIER_MAX_HZ = 500;

/** Peak master gain kept below clipping with headroom for optional brown noise. */
export const MAX_MASTER_GAIN = 0.28;

/** @type {readonly BrainwaveBand[]} */
export const BRAINWAVE_BANDS = [
	{
		id: 'delta',
		name: 'Delta',
		symbol: 'δ',
		minHz: 0.5,
		maxHz: 4.0,
		defaultHz: 3.0,
		defaultCarrierHz: 250,
		headline: 'Deep slow-wave sleep (N3)',
		description:
			'Slowest brainwaves (0.5–4 Hz). AASM defines N3 slow-wave sleep at 0.5–2 Hz; 3 Hz on a 250 Hz carrier lengthened N3 deep sleep in clinical EEG testing.',
		studyNote:
			'Jirakittayakorn & Wongsawat (2018) used 3 Hz on a 250 Hz carrier; AASM N3 slow waves span 0.5–2 Hz.',
		breathInSec: 4.5,
		breathOutSec: 6.5
	},
	{
		id: 'theta',
		name: 'Theta',
		symbol: 'θ',
		minHz: 4.0,
		maxHz: 8.0,
		defaultHz: 6.0,
		defaultCarrierHz: 250,
		headline: 'Light sleep transition (N1)',
		description:
			'Hypnagogic 4–8 Hz waves dominant during Stage N1 sleep onset and deep meditative calm.',
		studyNote: 'AASM scores Stage N1 light sleep by 4–7 Hz theta activity replacing waking alpha.',
		breathInSec: 4.0,
		breathOutSec: 6.0
	},
	{
		id: 'alpha',
		name: 'Alpha',
		symbol: 'α',
		minHz: 8.0,
		maxHz: 13.0,
		defaultHz: 10.0,
		defaultCarrierHz: 250,
		headline: 'Eyes-closed evening unwind',
		description:
			'Calm 8–13 Hz wakeful rhythm that dominates occipital EEG when resting quietly with eyes closed.',
		studyNote: 'AASM defines relaxed eyes-closed wakefulness by posterior dominant 8–13 Hz alpha.',
		breathInSec: 4.0,
		breathOutSec: 5.5
	},
	{
		id: 'beta',
		name: 'Beta',
		symbol: 'β',
		minHz: 13.0,
		maxHz: 30.0,
		defaultHz: 15.0,
		defaultCarrierHz: 300,
		headline: 'Steady low-beta focus',
		description:
			'Crisp 13–30 Hz cadence associated with alert, grounded concentration without harsh glare.',
		studyNote:
			'Oster (1973) noted clear binaural beat detection up to ~30 Hz on 200–500 Hz carriers.',
		breathInSec: 3.5,
		breathOutSec: 4.5
	}
];

/** @type {readonly WavePreset[]} */
export const WAVE_PRESETS = [
	{
		id: 'ultra-slow-n3-05hz',
		name: 'Ultra-Slow N3',
		subtitle: 'Slowest cortical slow wave',
		whenToUse:
			'Use for deep overnight rest when you want the slowest 2-second AASM N3 cortical oscillation cadence.',
		band: 'delta',
		beatHz: 0.5,
		carrierHz: 200,
		noiseLevel: 0.18,
		reference:
			'AASM Stage N3 lower boundary (0.5 Hz, 2000 ms period) — matches ultra-slow cortical up/down oscillations on a 200 Hz carrier (199.75 / 200.25 Hz).'
	},
	{
		id: 'sws-delta-1hz',
		name: 'Slow-Wave N3',
		subtitle: 'Deep dreamless rest',
		whenToUse:
			'Use for overnight playback or when you are already drowsy and want a classic deep slow-wave delta cadence.',
		band: 'delta',
		beatHz: 1.0,
		carrierHz: 200,
		noiseLevel: 0.18,
		reference:
			'AASM Stage N3 Slow-Wave Sleep (0.5–2.0 Hz) — 1.0 Hz sits near the center of human frontal delta slow waves (1000 ms period).'
	},
	{
		id: 'deep-delta-2hz',
		name: 'Deep Delta',
		subtitle: 'Steady deep sleep rest',
		whenToUse: 'Balanced middle-ground delta wave if 1 Hz feels too slow and 3 Hz feels too brisk.',
		band: 'delta',
		beatHz: 2.0,
		carrierHz: 220,
		noiseLevel: 0.16,
		reference:
			'AASM Stage N3 upper boundary (2.0 Hz, 500 ms period) on a 220 Hz carrier inside the optimal 200–500 Hz binaural window.'
	},
	{
		id: 'clinical-delta-3hz',
		name: 'Clinical Delta',
		subtitle: 'Fall into deep sleep faster',
		whenToUse:
			'Best all-around bedtime pick when you want to drop into deeper restorative sleep faster.',
		band: 'delta',
		beatHz: 3.0,
		carrierHz: 250,
		noiseLevel: 0.14,
		reference:
			'Jirakittayakorn & Wongsawat (2018) — 3.0 Hz on a 250 Hz carrier (248.5 / 251.5 Hz) shortened N3 latency and lengthened slow-wave sleep.'
	},
	{
		id: 'twilight-theta',
		name: 'N1 Theta Drift',
		subtitle: 'Cross from awake to asleep',
		whenToUse:
			'Use in your first 15–30 minutes in bed to drift from tired wakefulness into light sleep or deep meditation.',
		band: 'theta',
		beatHz: 6.0,
		carrierHz: 250,
		noiseLevel: 0.12,
		reference:
			'AASM Stage N1 sleep onset (4–7 Hz theta) — theta replaces waking occipital alpha as you begin drifting off.'
	},
	{
		id: 'evening-unwind',
		name: 'Alpha Unwind',
		subtitle: 'Quiet a racing mind',
		whenToUse:
			'Use while winding down before lights out—or resting with eyes closed—when your mind is still spinning from the day.',
		band: 'alpha',
		beatHz: 10.0,
		carrierHz: 250,
		noiseLevel: 0.1,
		reference:
			'AASM eyes-closed wakefulness (8–13 Hz alpha) — 10.0 Hz matches the typical posterior dominant relaxed alpha rhythm.'
	}
];

/** Sleep timer durations in minutes (0 = continuous, up to 8 hours). */
export const TIMER_OPTIONS = [0, 15, 30, 45, 60, 90, 120, 180, 240, 360, 480];

/**
 * Format a timer option in minutes for compact pill labels.
 *
 * @param {number} minutes
 */
export function formatTimerOption(minutes) {
	if (minutes <= 0) return '∞ Off';
	if (minutes < 60) return `${minutes}m`;
	return `${minutes / 60}h`;
}

/**
 * Format a timer option in minutes for accessible `<select>` labels.
 *
 * @param {number} minutes
 */
export function formatTimerLong(minutes) {
	if (minutes <= 0) return 'No timer';
	if (minutes < 60) return `${minutes} min`;
	const hours = minutes / 60;
	return hours === 1 ? '1 hour' : `${hours} hours`;
}

/**
 * Map a beat frequency (0.1–30.0 Hz) to a 0–1000 slider position with equal
 * 25% track width for Delta, Theta, Alpha, and Beta.
 *
 * @param {number} hz
 * @returns {number}
 */
export function beatHzToSliderPos(hz) {
	const safe = clampBeatHz(hz);
	const segments = BEAT_SLIDER_STOPS.length - 1;
	const segSpan = BEAT_SLIDER_MAX / segments;
	for (let i = 0; i < segments; i++) {
		const lo = BEAT_SLIDER_STOPS[i];
		const hi = BEAT_SLIDER_STOPS[i + 1];
		if (safe <= hi || i === segments - 1) {
			const t = (safe - lo) / (hi - lo);
			return Math.round(i * segSpan + clamp(t, 0, 1) * segSpan);
		}
	}
	return BEAT_SLIDER_MAX;
}

/**
 * Inverse of `beatHzToSliderPos`: map a 0–1000 slider position back to a
 * clamped 0.1 Hz-resolution beat frequency.
 *
 * @param {number} pos
 * @returns {number}
 */
export function sliderPosToBeatHz(pos) {
	const safe = clamp(pos, 0, BEAT_SLIDER_MAX);
	const segments = BEAT_SLIDER_STOPS.length - 1;
	const segSpan = BEAT_SLIDER_MAX / segments;
	const idx = Math.min(segments - 1, Math.floor(safe / segSpan));
	const t = (safe - idx * segSpan) / segSpan;
	const lo = BEAT_SLIDER_STOPS[idx];
	const hi = BEAT_SLIDER_STOPS[idx + 1];
	return clampBeatHz(lo + t * (hi - lo));
}

/**
 * @param {number} value
 * @param {number} min
 * @param {number} max
 */
export function clamp(value, min, max) {
	if (!Number.isFinite(value)) return min;
	return Math.min(max, Math.max(min, value));
}

/** @param {number} hz */
export function clampBeatHz(hz) {
	return Math.round(clamp(hz, MIN_BEAT_HZ, MAX_BEAT_HZ) * 10) / 10;
}

/** @param {number} hz */
export function clampCarrierHz(hz) {
	return Math.round(clamp(hz, MIN_CARRIER_HZ, MAX_CARRIER_HZ));
}

/**
 * @param {BrainwaveBandId} id
 * @returns {BrainwaveBand}
 */
export function getBandById(id) {
	return BRAINWAVE_BANDS.find((b) => b.id === id) ?? BRAINWAVE_BANDS[0];
}

/**
 * Classify a beat frequency (Hz) into its brainwave band.
 * Boundary values (4.0, 8.0, 13.0) belong to the lower band.
 *
 * @param {number} hz
 * @returns {BrainwaveBand}
 */
export function getBandForHz(hz) {
	const safe = clampBeatHz(hz);
	if (safe <= 4.0) return BRAINWAVE_BANDS[0];
	if (safe <= 8.0) return BRAINWAVE_BANDS[1];
	if (safe <= 13.0) return BRAINWAVE_BANDS[2];
	return BRAINWAVE_BANDS[3];
}

/**
 * Split a carrier pitch symmetrically into pure stereo frequencies separated by `beatHz`.
 * Example: carrier 250 Hz, beat 3.0 Hz -> 248.5 Hz (L) and 251.5 Hz (R), Δf = 3.000 Hz.
 *
 * @param {number} carrierHz
 * @param {number} beatHz
 * @returns {{ leftHz: number, rightHz: number, beatHz: number, periodMs: number }}
 */
export function getBinauralFrequencies(carrierHz, beatHz) {
	const carrier = clampCarrierHz(carrierHz);
	const beat = clampBeatHz(beatHz);
	const leftHz = Math.max(50, carrier - beat / 2);
	const rightHz = leftHz + beat;
	return {
		leftHz,
		rightHz,
		beatHz: rightHz - leftHz,
		periodMs: 1000 / (rightHz - leftHz)
	};
}

/**
 * Compute exact isochronic envelope timing parameters for a given beat frequency.
 *
 * Uses a 50% duty cycle, 100% modulation depth (true silence to peak), and
 * smooth raised-cosine (Hann) rise/fall ramps to maximize Auditory Steady-State
 * Response (ASSR) while preventing spectral splatter/clicks.
 *
 * @param {number} beatHz
 * @returns {{
 *   beatHz: number,
 *   periodMs: number,
 *   rampMs: number,
 *   plateauMs: number,
 *   silenceMs: number,
 *   transitionWidth: number
 * }}
 */
export function getIsochronicTiming(beatHz) {
	const beat = clampBeatHz(beatHz);
	const periodSec = 1 / beat;
	// Target 12–35 ms Hann rise/fall ramp, never exceeding 35% of one period so
	// plateau and silence remain distinct even at 30 Hz Beta.
	const targetRampSec = beat <= 4 ? 0.03 : beat <= 12 ? 0.015 : 0.01;
	const maxRampSec = periodSec * 0.35;
	const rampSec = Math.min(targetRampSec, maxRampSec);

	// For a triangle LFO x in [-1, 1] with slope |dx/dt| = 4 * beat,
	// a transition across [-w, +w] (Δx = 2w) takes t_ramp = 2w / (4 * beat) = w / (2 * beat).
	// Therefore w = 2 * beat * rampSec.
	const transitionWidth = clamp(2 * beat * rampSec, 0.04, 0.92);
	const actualRampSec = transitionWidth / (2 * beat);

	const halfPeriodMs = (periodSec * 1000) / 2;
	const rampMs = actualRampSec * 1000;
	const plateauMs = Math.max(0, halfPeriodMs - rampMs);
	const silenceMs = Math.max(0, halfPeriodMs - rampMs);

	return {
		beatHz: beat,
		periodMs: periodSec * 1000,
		rampMs,
		plateauMs,
		silenceMs,
		transitionWidth
	};
}

/**
 * Check whether the carrier pitch lies inside the peak binaural sensitivity
 * window (200–500 Hz, Licklider 1950; Perrott & Nelson 1969; Oster 1973).
 *
 * @param {number} carrierHz
 */
export function isOptimalBinauralCarrier(carrierHz) {
	return carrierHz >= OPTIMAL_CARRIER_MIN_HZ && carrierHz <= OPTIMAL_CARRIER_MAX_HZ;
}

/**
 * Wave period (temporal wavelength) in milliseconds for a given frequency in Hz.
 *
 * @param {number} hz
 */
export function getWavePeriodMs(hz) {
	return 1000 / clampBeatHz(hz);
}

/**
 * Perceptual volume curve (0..1 -> linear gain) with fine control at low
 * bedside volumes and a comfortable peak cap.
 *
 * @param {number} volume
 */
export function volumeToGain(volume) {
	const v = clamp(volume, 0, 1);
	return Math.pow(v, 1.8) * MAX_MASTER_GAIN;
}

/**
 * Format a stereo channel frequency cleanly, keeping 2 decimals when a half-beat
 * lands on `.x5` (e.g., 0.1 Hz -> 199.95 / 200.05 Hz, 0.5 Hz -> 199.75 / 200.25 Hz).
 *
 * @param {number} hz
 */
export function formatChannelHz(hz) {
	const roundedTenth = Math.round(hz * 10) / 10;
	return Math.abs(hz - roundedTenth) > 1e-4 ? hz.toFixed(2) : hz.toFixed(1);
}

/**
 * Format remaining seconds as `MM:SS` (or `H:MM:SS` over an hour).
 *
 * @param {number} totalSeconds
 */
export function formatRemaining(totalSeconds) {
	const secs = Math.max(0, Math.ceil(totalSeconds));
	const h = Math.floor(secs / 3600);
	const m = Math.floor((secs % 3600) / 60);
	const s = secs % 60;
	const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');
	return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}
