<script>
	/**
	 * neuron.red Harmonic Pulse brand mark.
	 *
	 * Shares the exact geometric crescent path (R=161 / R=142.95) and (336, 202)
	 * focal point with azure.blue, adapting automatically to `[data-night-shift="red"]`
	 * zero-blue-light OLED colors via scoped CSS custom properties.
	 */

	/** @type {{ variant?: 'master' | 'compact', class?: string }} */
	let { variant = 'compact', class: className = '' } = $props();

	const CRESCENT_PATH = 'M 256,95 A 161,161 0 1,0 395.43,336.5 A 142.95,142.95 0 1,1 256,95 Z';

	const uid = $props.id();
	const ringClipId = `${uid}-ring`;
	const moonClipId = `${uid}-moon`;
	const strokeGradId = `${uid}-stroke`;
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 512 512"
	fill="none"
	class={`nr-brand-mark ${className}`.trim()}
	aria-hidden="true"
>
	{#if variant === 'master'}
		<defs>
			<clipPath id={ringClipId}>
				<circle cx="256" cy="256" r="214" />
			</clipPath>
			<clipPath id={moonClipId}>
				<path d={CRESCENT_PATH} />
			</clipPath>
			<linearGradient
				id={strokeGradId}
				x1="70"
				y1="50"
				x2="442"
				y2="462"
				gradientUnits="userSpaceOnUse"
			>
				<stop offset="0%" class="nr-stop-start" stop-opacity="0.96" />
				<stop offset="100%" class="nr-stop-end" stop-opacity="0.80" />
			</linearGradient>
		</defs>

		<!-- Faint dual-channel binaural wave lines + concentric breath ring -->
		<g
			clip-path={`url(#${ringClipId})`}
			class="nr-grid"
			stroke-opacity="0.42"
			stroke-width="3.4"
			fill="none"
		>
			<circle cx="256" cy="256" r="184" stroke-opacity="0.24" stroke-dasharray="6 10" />
			<path d="M 30,220 Q 105,172 180,220 T 330,220 T 482,220" />
			<path d="M 30,236 Q 112,188 194,236 T 358,236 T 496,236" stroke-opacity="0.28" />
			<path d="M 30,294 Q 105,342 180,294 T 330,294 T 482,294" stroke-opacity="0.34" />
		</g>

		<!-- Outer harmonic circle (optically matched to azure.blue's R=228 hexagon) -->
		<circle cx="256" cy="256" r="214" stroke={`url(#${strokeGradId})`} stroke-width="9" />

		<!-- Shared crescent interior + subtle oscilloscope harmonic arcs -->
		<path d={CRESCENT_PATH} class="nr-crescent-fill" />
		<g
			clip-path={`url(#${moonClipId})`}
			class="nr-inner-waves"
			stroke-opacity="0.50"
			stroke-width="3.2"
			fill="none"
		>
			<path d="M 80,190 Q 145,152 210,190 T 340,190" />
			<path d="M 75,232 Q 140,194 205,232 T 335,232" />
			<path d="M 75,274 Q 145,236 215,274 T 355,274" />
			<path d="M 85,316 Q 160,278 235,316 T 385,316" />
			<path d="M 105,358 Q 185,322 265,358 T 415,358" />
			<path d="M 140,398 Q 220,368 300,398 T 430,398" />
		</g>

		<!-- Harmonic Pulse accent at (336, 202) -->
		<circle
			cx="336"
			cy="202"
			r="44"
			class="nr-pulse-stroke"
			stroke-opacity="0.26"
			stroke-width="3.2"
		/>
		<circle
			cx="336"
			cy="202"
			r="28"
			class="nr-pulse-mid"
			stroke-opacity="0.50"
			stroke-width="3.8"
			fill-opacity="0.14"
		/>
		<circle cx="336" cy="202" r="10" class="nr-pulse-core" />

		<!-- Shared crisp crescent rim -->
		<path d={CRESCENT_PATH} class="nr-crescent-rim" stroke-width="9" stroke-linejoin="round" />
	{:else}
		<circle cx="256" cy="256" r="214" class="nr-compact-ring" stroke-width="22" />
		<circle
			cx="336"
			cy="202"
			r="44"
			class="nr-pulse-stroke"
			stroke-opacity="0.38"
			stroke-width="11"
		/>
		<circle
			cx="336"
			cy="202"
			r="24"
			class="nr-pulse-mid"
			stroke-opacity="0.72"
			stroke-width="11"
			fill-opacity="0.18"
		/>
		<circle cx="336" cy="202" r="10" class="nr-pulse-core" />
		<path d={CRESCENT_PATH} class="nr-crescent-rim" stroke-width="22" stroke-linejoin="round" />
	{/if}
</svg>

<style>
	.nr-brand-mark {
		--nr-stroke-start: #f43f5e;
		--nr-stroke-end: #b91c1c;
		--nr-grid: #be123c;
		--nr-pulse-stroke: #fb7185;
		--nr-pulse-fill: #e54953;
		--nr-crescent-fill: #1e1116;
		--nr-inner-waves: #fda4af;
		--nr-crescent-rim: #e2e8f0;
	}

	:global(:root:not(.dark)) .nr-brand-mark {
		--nr-stroke-start: #14171f;
		--nr-stroke-end: #2b303b;
		--nr-grid: #656b76;
		--nr-pulse-stroke: #cf303a;
		--nr-pulse-fill: #e54953;
		--nr-crescent-fill: #ffffff;
		--nr-inner-waves: #2b303b;
		--nr-crescent-rim: #14171f;
	}

	:global([data-night-shift='red']) .nr-brand-mark {
		--nr-stroke-start: #ff2a00;
		--nr-stroke-end: #990000;
		--nr-grid: #b30000;
		--nr-pulse-stroke: #ff3300;
		--nr-pulse-fill: #ff1a00;
		--nr-crescent-fill: #0a0000;
		--nr-inner-waves: #ff3300;
		--nr-crescent-rim: #ff2200;
	}

	.nr-stop-start {
		stop-color: var(--nr-stroke-start);
	}

	.nr-stop-end {
		stop-color: var(--nr-stroke-end);
	}

	.nr-grid {
		stroke: var(--nr-grid);
	}

	.nr-compact-ring {
		stroke: var(--nr-stroke-start);
	}

	.nr-crescent-fill {
		fill: var(--nr-crescent-fill);
	}

	.nr-inner-waves {
		stroke: var(--nr-inner-waves);
	}

	.nr-pulse-stroke {
		stroke: var(--nr-pulse-stroke);
	}

	.nr-pulse-mid {
		stroke: var(--nr-pulse-stroke);
		fill: var(--nr-pulse-fill);
	}

	.nr-pulse-core {
		fill: var(--nr-pulse-stroke);
	}

	.nr-crescent-rim {
		stroke: var(--nr-crescent-rim);
	}
</style>
