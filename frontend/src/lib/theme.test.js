import { beforeEach, describe, expect, it, vi } from 'vitest';

// jsdom has no matchMedia; stub one whose OS preference each test sets.
let osDark = false;
/** @type {Set<() => void>} */
const listeners = new Set();
window.matchMedia = /** @type {any} */ (
	vi.fn(() => ({
		get matches() {
			return osDark;
		},
		addEventListener: (/** @type {string} */ _e, /** @type {() => void} */ fn) => listeners.add(fn)
	}))
);

/** Fresh module per test so the stored preference is re-read. */
async function load() {
	vi.resetModules();
	return import('./theme.svelte.js');
}

describe('theme', () => {
	beforeEach(() => {
		localStorage.clear();
		listeners.clear();
		osDark = false;
		document.documentElement.className = 'dark';
	});

	it('defaults to Dark without storing anything', async () => {
		const { theme, initTheme } = await load();
		initTheme();
		expect(theme.preference).toBe('dark');
		expect(document.documentElement.classList.contains('dark')).toBe(true);
	});

	it('switches to Light and remembers it', async () => {
		const { setTheme } = await load();
		setTheme('light');
		expect(document.documentElement.classList.contains('dark')).toBe(false);
		expect(localStorage.getItem('theme')).toBe('light');

		const reloaded = await load();
		expect(reloaded.theme.preference).toBe('light');
	});

	it('choosing the default clears the stored value', async () => {
		const { setTheme } = await load();
		setTheme('light');
		setTheme('dark');
		expect(localStorage.getItem('theme')).toBeNull();
	});

	it('System follows the OS, including later changes', async () => {
		const { setTheme, initTheme } = await load();
		initTheme();
		setTheme('system');
		expect(document.documentElement.classList.contains('dark')).toBe(false);

		osDark = true;
		listeners.forEach((fn) => fn());
		expect(document.documentElement.classList.contains('dark')).toBe(true);
	});

	it('ignores a corrupt stored value', async () => {
		localStorage.setItem('theme', 'sepia');
		const { theme } = await load();
		expect(theme.preference).toBe('dark');
	});
});
