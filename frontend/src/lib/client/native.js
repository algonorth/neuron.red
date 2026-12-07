import { Capacitor } from '@capacitor/core';

/**
 * Native-shell niceties: status bar, splash screen, hardware back button.
 * Dynamic imports keep the plugin JS out of the web bundle entirely.
 * Called fire-and-forget from the root layout's onMount — that runs only
 * after +layout.js's load() has resolved auth, so the first paint under the
 * splash is already the real UI (guest form or AppShell), never a flash of
 * wrong state.
 */
export async function initNative() {
	if (!Capacitor.isNativePlatform()) return;

	const [{ App }, { SplashScreen }] = await Promise.all([
		import('@capacitor/app'),
		import('@capacitor/splash-screen')
	]);

	// Status-bar style follows the theme: initTheme() (root layout) syncs it.

	if (Capacitor.getPlatform() === 'android') {
		// Standard Android UX: back walks webview history, and from the
		// stack root it backgrounds the app instead of killing it.
		App.addListener('backButton', ({ canGoBack }) => {
			if (canGoBack) {
				history.back();
			} else {
				App.minimizeApp();
			}
		});
	}

	// launchAutoHide is off in capacitor.config.ts; hide one frame after the
	// real UI has painted.
	requestAnimationFrame(() => SplashScreen.hide());
}

/**
 * Match the status bar to the active theme: light glyphs on Dark/Red-Shift,
 * dark glyphs on Paper. Called on startup and on every theme or Red-Shift switch.
 * @param {boolean} dark
 * @param {boolean} [redShift]
 */
export async function syncNativeTheme(dark, redShift = false) {
	if (!Capacitor.isNativePlatform()) return;
	const { StatusBar, Style } = await import('@capacitor/status-bar');
	await StatusBar.setStyle({ style: redShift || dark ? Style.Dark : Style.Light });
	if (Capacitor.getPlatform() === 'android') {
		// The page color (ink-950 in each theme). A no-op on Android 15+
		// edge-to-edge, where the webview's body shows through anyway.
		const color = redShift ? '#000000' : dark ? '#0a0e16' : '#f4f3ef';
		await StatusBar.setBackgroundColor({ color });
	}
}
