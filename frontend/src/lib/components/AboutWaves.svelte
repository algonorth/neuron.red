<script>
	import { slide } from 'svelte/transition';

	/** @type {{ open?: boolean }} */
	let { open = $bindable(false) } = $props();
</script>

<section
	id="about-waves"
	class="scroll-mt-6 rounded-2xl border border-ink-800 bg-ink-900/60"
	aria-labelledby="about-waves-heading"
>
	<button
		type="button"
		onclick={() => (open = !open)}
		aria-expanded={open}
		class="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 px-5 py-3.5 text-left text-xs font-medium text-ink-300 transition-colors hover:text-ink-100"
	>
		<span class="flex items-center gap-2">
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.6"
				class="size-4 shrink-0 text-lynx-400"
				aria-hidden="true"
			>
				<path
					stroke-linecap="round"
					stroke-linejoin="round"
					d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25"
				/>
			</svg>
			<span id="about-waves-heading">How neuron.red generates accurate waves</span>
		</span>
		<span class="flex shrink-0 items-center gap-2 text-2xs text-ink-400">
			<span class="hidden sm:inline">EEG specs &amp; circadian color</span>
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.6"
				class={`size-3.5 text-ink-500 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
				aria-hidden="true"
			>
				<path stroke-linecap="round" stroke-linejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
			</svg>
		</span>
	</button>

	{#if open}
		<div transition:slide={{ duration: 240 }} class="border-t border-ink-800/80 px-5 py-5 sm:px-6">
			<div class="space-y-5">
				<div>
					<h2 class="text-base font-semibold tracking-tight text-ink-100">
						Why accurate waveform synthesis matters
					</h2>
					<p class="mt-2 text-sm leading-relaxed text-ink-300">
						Pre-recorded MP3 streams, stereo reverb, and dynamics compressors quietly distort the
						exact brainwave frequencies advertised by many sleep apps.
						<span class="font-medium text-ink-100">neuron.red</span> synthesizes every tone live in your
						browser's Web Audio engine to match peer-reviewed psychoacoustic and sleep-EEG specifications.
					</p>
				</div>

				<div class="space-y-4 border-t border-ink-800/80 pt-4">
					<div>
						<h3 class="text-xs font-semibold tracking-[0.08em] text-ink-200 uppercase">
							Where common sleep audio gets wavelengths wrong
						</h3>
						<ul class="mt-2.5 space-y-2 text-xs leading-relaxed text-ink-400">
							<li>
								<span class="font-medium text-ink-200">Accidental frequency doubling:</span>
								Applying
								<span class="font-mono text-ink-300">±beatHz</span> to each ear instead of
								<span class="font-mono text-ink-300">±beatHz / 2</span>, or full-wave rectifying an
								LFO (<span class="font-mono text-ink-300">|sin|</span>), produces
								<span class="text-ink-200">2× the advertised frequency</span>, turning a 2 Hz Delta
								wave into 4 Hz Theta.
							</li>
							<li>
								<span class="font-medium text-ink-200">
									Stereo crosstalk &amp; MP3 compression:
								</span>
								Lossy MP3/AAC joint-stereo encoding, reverb, or stereo-linked compressors bleed the left
								and right channels together and pump their amplitude, breaking the pure dichotic isolation
								binaural beats require.
							</li>
							<li>
								<span class="font-medium text-ink-200">
									Harmonic distortion on sub-100 Hz carriers:
								</span>
								Small earbud and phone speakers struggle below 100 Hz and distort fundamentals into 2nd
								harmonics, which beat at twice the target frequency.
							</li>
							<li>
								<span class="font-medium text-ink-200">Jittery or harsh isochronic pulses:</span>
								Using JavaScript timers (<span class="font-mono text-ink-300">setInterval</span>)
								adds 10–50 ms of timing drift, while raw un-ramped square waves create broadband
								click splatter and shallow modulation floors weaken cortical response.
							</li>
						</ul>
					</div>

					<div class="border-t border-ink-800/80 pt-4">
						<h3 class="text-xs font-semibold tracking-[0.08em] text-ink-200 uppercase">
							What the peer-reviewed studies specify
						</h3>
						<div class="mt-2.5 grid gap-3 sm:grid-cols-2">
							<div class="rounded-xl border border-ink-800/80 bg-ink-950/55 p-3.5">
								<p class="text-xs font-semibold text-lynx-300">
									Optimal binaural carrier (200–500 Hz)
								</p>
								<p class="mt-1 text-xs leading-relaxed text-ink-400">
									<em>Oster (1973, Scientific American)</em>, <em>Licklider et al. (1950)</em>, and
									<em>Perrott &amp; Nelson (1969)</em> showed that binaural beats depend on
									phase-locking in the brainstem's superior olivary complex, peaking between
									<span class="text-ink-200">200–500 Hz</span> and fading sharply above 1,000 Hz.
								</p>
							</div>

							<div class="rounded-xl border border-ink-800/80 bg-ink-950/55 p-3.5">
								<p class="text-xs font-semibold text-lynx-300">
									Clinical EEG sleep-stage wavelengths
								</p>
								<p class="mt-1 text-xs leading-relaxed text-ink-400">
									Under <em>AASM sleep-scoring standards</em>, Stage N3 slow-wave sleep spans
									<span class="text-ink-200">0.5–2.0 Hz</span> (500–2000 ms period), Stage N1
									transition uses <span class="text-ink-200">4–7 Hz</span> Theta, and eyes-closed
									unwind uses <span class="text-ink-200">8–13 Hz</span> Alpha.
								</p>
							</div>

							<div class="rounded-xl border border-ink-800/80 bg-ink-950/55 p-3.5">
								<p class="text-xs font-semibold text-lynx-300">3 Hz / 250 Hz N3 sleep protocol</p>
								<p class="mt-1 text-xs leading-relaxed text-ink-400">
									<em>Jirakittayakorn &amp; Wongsawat (2018, Frontiers in Human Neuroscience)</em>
									found that a <span class="text-ink-200">3.0 Hz</span> binaural beat on a
									<span class="text-ink-200">250 Hz</span> carrier (248.5 Hz L / 251.5 Hz R; 333.3 ms
									period) shortened N3 latency and increased deep slow-wave sleep duration.
								</p>
							</div>

							<div class="rounded-xl border border-ink-800/80 bg-ink-950/55 p-3.5">
								<p class="text-xs font-semibold text-lynx-300">Isochronic ASSR envelope shape</p>
								<p class="mt-1 text-xs leading-relaxed text-ink-400">
									Auditory Steady-State Response (ASSR) research shows clean speaker-friendly
									entrainment needs <span class="text-ink-200">100% modulation depth</span> (true
									silence to peak), an exact <span class="text-ink-200">50% duty cycle</span>, and
									smooth <span class="text-ink-200">10–30 ms raised-cosine (Hann) ramps</span> to prevent
									clicks.
								</p>
							</div>
						</div>
					</div>

					<div class="border-t border-ink-800/80 pt-4">
						<h3 class="text-xs font-semibold tracking-[0.08em] text-ink-200 uppercase">
							How neuron.red guarantees accurate waves
						</h3>
						<ul class="mt-2.5 space-y-2 text-xs leading-relaxed text-ink-400">
							<li>
								<span class="font-medium text-ink-200">Zero-crosstalk discrete stereo bus:</span> In Binaural
								mode, two pure sine oscillators route into explicit discrete L/R channels with no stereo-linked
								compressor, no reverb, and no lossy audio compression.
							</li>
							<li>
								<span class="font-medium text-ink-200">
									Audio-rate raised-cosine isochronic shaping:
								</span>
								In Isochronic mode, an audio-rate triangle LFO drives a 2048-point odd-symmetric Hann
								shaper (<span class="tabular-nums">4×</span> oversampled), locking in exact 50.0% duty
								cycle, 100% silence-to-peak depth, and click-free ramps across 0.1–30.0 Hz.
							</li>
							<li>
								<span class="font-medium text-ink-200">Real-time signal verification:</span>
								Built-in oscilloscope and FFT analysis tap directly off the pure stereo bus to measure
								Left/Right carrier frequencies, beat difference (<span
									class="font-mono text-ink-300"
								>
									Δf
								</span>), and exact wave period (<span class="font-mono text-ink-300">T</span>).
							</li>
						</ul>
					</div>

					<div class="border-t border-ink-800/80 pt-4">
						<h3 class="text-xs font-semibold tracking-[0.08em] text-ink-200 uppercase">
							Circadian-safe color &amp; true B = 00 Red-Shift
						</h3>
						<p class="mt-2 text-xs leading-relaxed text-ink-400">
							Retinal melanopsin cells (<span class="text-ink-200">ipRGCs</span>) peak near
							<span class="text-ink-200">480 nm</span> (blue-cyan) and remain sensitive through
							green (<span class="text-ink-200">500–555 nm</span>), then drop near zero in
							long-wavelength red (<span class="text-ink-200">&gt;620 nm</span>). Most night themes
							still use pastel reds or warm grays that emit blue light.
						</p>
						<ul class="mt-2.5 space-y-2 text-xs leading-relaxed text-ink-400">
							<li>
								<span class="font-medium text-ink-200">Low-green crimson accent in Dark mode:</span>
								The default dark theme uses a deep crimson accent (<span
									class="font-mono text-ink-300"
								>
									#cf303a
								</span>) instead of bright blue or high-luminance gold, keeping green subpixel
								output near
								<span class="text-ink-200">3% linear emission</span> while preserving crisp contrast.
							</li>
							<li>
								<span class="font-medium text-ink-200">
									True zero-blue Red-Shift (<span class="font-mono text-ink-300">B = 00</span>):
								</span>
								Red-Shift switches every theme token (text, controls, borders, status alerts, the breathing
								orb canvas, and the live oscilloscope) to strict
								<span class="font-mono text-ink-300">B = 00</span> long-wavelength red on pure
								<span class="font-mono text-ink-300">#000000</span> OLED black, cutting blue subpixel
								emission to zero and using dark zero-light labels on filled buttons.
							</li>
							<li>
								<span class="font-medium text-ink-200">Dark-bedroom screen dimming:</span> Dim mode
								blacks out the entire interface on pure
								<span class="font-mono text-ink-300">#000000</span>
								OLED black and fades out the wake cue after 5 seconds so your screen stays completely
								dark while audio plays.
							</li>
						</ul>
					</div>
				</div>
			</div>
		</div>
	{/if}
</section>
