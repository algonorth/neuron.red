import { syncNativeTheme } from '#lib/client/native.js';

/**
 * Appearance: Light (Paper), Dark (Dusk) or System. Dark is the default.
 *
 * The preference is a device setting, kept in localStorage under
 * `theme` — it must be readable synchronously, because the inline script
 * in app.html applies it before first paint (no flash of the wrong
 * theme). Keep the key and values in sync with that script.
 *
 * The resolved theme is expressed only as the `dark` class on <html>;
 * app.css remaps the color scale from it.
 */

/** @typedef {'light' | 'dark' | 'system'} ThemePreference */

export const THEME_KEY = 'theme';
/** @type {ThemePreference} */
export const DEFAULT_THEME = 'dark';

/** @type {ThemePreference[]} */
const PREFERENCES = ['light', 'dark', 'system'];

/** @param {unknown} value @returns {value is ThemePreference} */
function isPreference(value) {
	return PREFERENCES.includes(/** @type {ThemePreference} */ (value));
}

/** @returns {ThemePreference} */
function readStored() {
	try {
		const stored = localStorage.getItem(THEME_KEY);
		return isPreference(stored) ? stored : DEFAULT_THEME;
	} catch {
		return DEFAULT_THEME;
	}
}

const systemDark =
	typeof window !== 'undefined' && window.matchMedia
		? window.matchMedia('(prefers-color-scheme: dark)')
		: null;

export const theme = $state({
	/** @type {ThemePreference} */
	preference: readStored(),
	/** Whether the page is currently dark (System resolved). */
	dark: true
});

/** @param {ThemePreference} preference */
function resolveDark(preference) {
	if (preference === 'system') return systemDark ? systemDark.matches : true;
	return preference === 'dark';
}

let switchTimer = /** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined);

/**
 * Sync browser `<meta name="theme-color">` and native status bar with the active palette.
 * @param {boolean} dark
 * @param {boolean} redShift
 */
export function syncThemeChrome(dark, redShift) {
	if (typeof document !== 'undefined') {
		const meta = document.querySelector('meta[name="theme-color"]');
		if (meta) {
			meta.setAttribute('content', redShift ? '#000000' : dark ? '#0a0e16' : '#f4f3ef');
		}
	}
	void syncNativeTheme(dark, redShift);
}

/** @param {{ animate?: boolean }} [opts] */
function apply({ animate = false } = {}) {
	const dark = resolveDark(theme.preference);
	const root = document.documentElement;
	const changed = root.classList.contains('dark') !== dark;
	theme.dark = dark;
	if (changed && animate) {
		// Cross-fade colors for this one switch only (see app.css).
		root.classList.add('theme-switching');
		clearTimeout(switchTimer);
		switchTimer = setTimeout(() => root.classList.remove('theme-switching'), 260);
	}
	root.classList.toggle('dark', dark);
	syncThemeChrome(dark, root.dataset.nightShift === 'red');
}

/** @param {ThemePreference} preference */
export function setTheme(preference) {
	theme.preference = preference;
	try {
		if (preference === DEFAULT_THEME) localStorage.removeItem(THEME_KEY);
		else localStorage.setItem(THEME_KEY, preference);
	} catch {
		// Storage unavailable (private mode): the choice lasts this session.
	}
	apply({ animate: true });
}

/** Call once on startup: resolves the stored preference and follows the OS while on System. */
export function initTheme() {
	apply();
	systemDark?.addEventListener('change', () => {
		if (theme.preference === 'system') apply({ animate: true });
	});
}
