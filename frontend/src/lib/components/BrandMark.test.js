import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import BrandMark from './BrandMark.svelte';

const SHARED_CRESCENT = 'M 256,95 A 161,161 0 1,0 395.43,336.5 A 142.95,142.95 0 1,1 256,95 Z';

describe('BrandMark', () => {
	it('renders the compact 3-element icon by default with the shared crescent path', () => {
		const { container } = render(BrandMark, { props: { class: 'size-6' } });

		const svg = container.querySelector('svg');
		expect(svg?.getAttribute('viewBox')).toBe('0 0 512 512');
		expect(svg?.classList.contains('size-6')).toBe(true);
		expect(container.querySelector('defs')).toBeNull();

		const crescent = container.querySelector('path.nr-crescent-rim');
		expect(crescent?.getAttribute('d')).toBe(SHARED_CRESCENT);
	});

	it('renders the master emblem with unique SVG def IDs and the shared crescent path', () => {
		const first = render(BrandMark, { props: { variant: 'master', class: 'size-16' } });
		const second = render(BrandMark, { props: { variant: 'master', class: 'size-16' } });

		const grad1 = first.container.querySelector('linearGradient')?.getAttribute('id');
		const grad2 = second.container.querySelector('linearGradient')?.getAttribute('id');
		expect(grad1).toBeTruthy();
		expect(grad2).toBeTruthy();
		expect(grad1).not.toBe(grad2);

		const crescentPaths = first.container.querySelectorAll(`path[d="${SHARED_CRESCENT}"]`);
		// clipPath + filled interior + outer rim
		expect(crescentPaths.length).toBe(3);
	});
});
