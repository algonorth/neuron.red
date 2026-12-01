import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

// Single home for the bearer token used by the native (Capacitor) client.
// Native persists via @capacitor/preferences (SharedPreferences on Android,
// UserDefaults on iOS) instead of the webview's localStorage; web keeps
// localStorage, though the browser client authenticates with cookies and
// never stores a token in practice. Everything is async because the native
// plugin is, so every caller must await.

const TOKEN_KEY = 'auth_token';

/** @returns {Promise<string | null>} */
export async function getStoredToken() {
	if (Capacitor.isNativePlatform()) {
		const { value } = await Preferences.get({ key: TOKEN_KEY });
		return value;
	}
	return localStorage.getItem(TOKEN_KEY);
}

/** @param {string} value */
export async function setStoredToken(value) {
	if (Capacitor.isNativePlatform()) {
		await Preferences.set({ key: TOKEN_KEY, value });
		return;
	}
	localStorage.setItem(TOKEN_KEY, value);
}

export async function clearStoredToken() {
	if (Capacitor.isNativePlatform()) {
		await Preferences.remove({ key: TOKEN_KEY });
		return;
	}
	localStorage.removeItem(TOKEN_KEY);
}
