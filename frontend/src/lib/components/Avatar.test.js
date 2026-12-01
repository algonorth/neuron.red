import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import Avatar from './Avatar.svelte';

describe('Avatar', () => {
	it('falls back to the first letter of the name when there is no photo', () => {
		const { container } = render(Avatar, {
			props: { name: 'planet check', avatarUrl: null, class: 'size-7 text-xs' }
		});

		// getByText throws when absent, so reaching the assertion proves presence.
		expect(screen.getByText('P')).toBeTruthy();
		expect(container.querySelector('img')).toBeNull();
	});

	it('renders the photo when avatarUrl is set', () => {
		const url = 'http://localhost/storage/avatars/planet.jpg';
		const { container } = render(Avatar, {
			props: { name: 'planet check', avatarUrl: url, class: 'size-7 text-xs' }
		});

		const img = container.querySelector('img');
		expect(img).not.toBeNull();
		expect(img?.getAttribute('src')).toBe(url);
		expect(screen.queryByText('P')).toBeNull();
	});
});
