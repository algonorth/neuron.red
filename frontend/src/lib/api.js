import { Capacitor } from '@capacitor/core';
import { goto } from '$app/navigation';
import { authState } from '#lib/stores/auth.svelte.js';
import { getStoredToken, setStoredToken, clearStoredToken } from '#lib/tokenStorage.js';

// Every failure thrown by this module is an ApiError, so catch blocks can
// read `.errors` (Laravel's validation bag) and `.status` without guessing.
export class ApiError extends Error {
	/**
	 * @param {string} message
	 * @param {Record<string, string[]>} [errors] Field name → messages, as Laravel sends them.
	 * @param {number} [status] HTTP status, when the failure came from a response.
	 */
	constructor(message, errors = {}, status = undefined) {
		super(message);
		this.name = 'ApiError';
		this.errors = errors;
		this.status = status;
	}
}

// Funnel for catch blocks: whatever was thrown (ApiError, a network
// TypeError, a plain value) comes back as an ApiError, so UI code can read
// `.message`/`.errors` without narrowing `unknown` at every site.
/**
 * @param {unknown} err
 * @returns {ApiError}
 */
export function asApiError(err) {
	if (err instanceof ApiError) return err;
	if (err instanceof Error) return new ApiError(err.message);
	return new ApiError('Request failed');
}

/** @param {string} name @returns {string | null} */
function getCookie(name) {
	const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
	return match ? decodeURIComponent(match[2]) : null;
}

// Accounts/backend API are disabled in static-only builds (when VITE_API_BASE
// is unset). Set VITE_API_BASE (e.g. https://api.neuron.red or
// http://localhost:8180 for local Sail dev) to enable login and accounts.
/** @returns {boolean} */
export function isAuthEnabled() {
	return Boolean(import.meta.env.VITE_API_BASE?.trim());
}

// Exported for unit tests.
/** @returns {string} */
export function resolveApiBase() {
	// Build-time override for production/staging/dev API builds — set
	// VITE_API_BASE in frontend/.env (see .env.example). When unset, the app
	// runs in static-only mode (see isAuthEnabled); the defaults below remain
	// for direct API/emulator callers and unit tests.
	if (import.meta.env.VITE_API_BASE) return import.meta.env.VITE_API_BASE;
	// The Android emulator reaches the host machine via 10.0.2.2.
	if (Capacitor.getPlatform() === 'android') return 'http://10.0.2.2:8180';
	return 'http://localhost:8180';
}

export const API_BASE = resolveApiBase();

// Exported for unit tests.
/**
 * @param {Response} res
 * @returns {Promise<ApiError>}
 */
export async function parseError(res) {
	try {
		const data = await res.json();
		const firstFieldError = data.errors ? Object.values(data.errors)[0]?.[0] : null;
		return new ApiError(
			firstFieldError || data.message || 'Request failed',
			data.errors || {},
			res.status
		);
	} catch {
		return new ApiError('Request failed', {}, res.status);
	}
}

// In-memory copy of the native bearer token; the persistent copy lives
// behind the async adapter in tokenStorage.js and is read lazily on the
// first authenticated request.
let token = /** @type {string | null} */ (null);

/** @param {string} value */
async function storeToken(value) {
	token = value;
	await setStoredToken(value);
}

// Forced logout: the backend said 401 while we believed we were logged
// in, so the session or token has lapsed (e.g. Sanctum expiration).
// Reset to a clean logged-out state and land on the login screen with
// an explanation instead of surfacing a cryptic "Unauthenticated."
async function handleUnauthenticated() {
	authState.user = null;
	authState.notice = 'Your session has expired. Please log in again.';
	authState.pendingTwoFactorChallenge = null;
	token = null;
	await clearStoredToken();
	await goto('/login');
}

// Everything lives under /api/* now — the browser (cookie) and Capacitor
// (bearer token) clients hit the exact same paths. Only the transport
// differs: cookies+CSRF for web, Authorization header for native.
/**
 * @param {string} path
 * @param {Record<string, unknown>} body
 * @returns {Promise<any>}
 */
async function guestFetch(path, body) {
	if (Capacitor.isNativePlatform()) {
		const res = await fetch(`${API_BASE}${path}`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
			body: JSON.stringify(body)
		});
		if (!res.ok) throw await parseError(res);
		return res.json();
	}

	await fetch(`${API_BASE}/sanctum/csrf-cookie`, { credentials: 'include' });
	const res = await fetch(`${API_BASE}${path}`, {
		method: 'POST',
		credentials: 'include',
		headers: {
			'Content-Type': 'application/json',
			Accept: 'application/json',
			'X-XSRF-TOKEN': getCookie('XSRF-TOKEN') ?? ''
		},
		body: JSON.stringify(body)
	});
	if (!res.ok) throw await parseError(res);
	return res.json();
}

/**
 * @param {string} email
 * @param {string} password
 * @param {boolean} [remember] Keep the web session alive across browser
 *   restarts (recaller cookie). Meaningless for native token clients.
 */
export async function login(email, password, remember = false) {
	const data = await guestFetch('/api/login', { email, password, remember });

	if (data.two_factor) {
		return { twoFactor: true, challenge: data.challenge ?? null };
	}

	if (Capacitor.isNativePlatform()) {
		await storeToken(data.token);
	}

	authState.user = data.user;
	authState.notice = null;
	return { twoFactor: false, user: data.user };
}

/**
 * @param {{ code?: string | null, recoveryCode?: string | null, challenge?: string | null }} params
 */
export async function twoFactorChallenge({ code, recoveryCode, challenge }) {
	/** @type {{ code?: string | null, recovery_code?: string | null, challenge?: string | null }} */
	const body = code ? { code } : { recovery_code: recoveryCode };
	if (Capacitor.isNativePlatform()) body.challenge = challenge;

	const data = await guestFetch('/api/two-factor-challenge', body);

	if (Capacitor.isNativePlatform()) {
		await storeToken(data.token);
	}

	authState.user = data.user;
	authState.notice = null;
	authState.pendingTwoFactorChallenge = null;
	return data.user;
}

/** @param {string} currentPassword */
export async function enableTwoFactor(currentPassword) {
	const res = await apiFetch('/api/user/two-factor-authentication', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ current_password: currentPassword })
	});
	if (!res.ok) throw await parseError(res);
	return res.json();
}

/** @param {string} code */
export async function confirmTwoFactor(code) {
	const res = await apiFetch('/api/user/confirmed-two-factor-authentication', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ code })
	});
	if (!res.ok) throw await parseError(res);
	return res.json();
}

/** @param {string} currentPassword */
export async function disableTwoFactor(currentPassword) {
	const res = await apiFetch('/api/user/two-factor-authentication', {
		method: 'DELETE',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ current_password: currentPassword })
	});
	if (!res.ok) throw await parseError(res);
	return res.json();
}

// The backend wraps recovery codes in a `recovery_codes` envelope; unwrap
// here so callers keep receiving a plain string[].
/** @param {string} currentPassword @returns {Promise<string[]>} */
export async function viewRecoveryCodes(currentPassword) {
	const res = await apiFetch('/api/user/two-factor-recovery-codes/view', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ current_password: currentPassword })
	});
	if (!res.ok) throw await parseError(res);
	return (await res.json()).recovery_codes;
}

/** @param {string} currentPassword @returns {Promise<string[]>} */
export async function regenerateRecoveryCodes(currentPassword) {
	const res = await apiFetch('/api/user/two-factor-recovery-codes/regenerate', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ current_password: currentPassword })
	});
	if (!res.ok) throw await parseError(res);
	return (await res.json()).recovery_codes;
}

export async function logout() {
	try {
		await apiFetch('/api/logout', { method: 'POST' });
	} finally {
		token = null;
		await clearStoredToken();
		authState.user = null;
		authState.pendingTwoFactorChallenge = null;
	}
}

/**
 * @param {string} name
 * @param {string} handle
 * @param {string} email
 * @param {string} password
 * @param {string} passwordConfirmation
 */
export async function register(name, handle, email, password, passwordConfirmation) {
	const data = await guestFetch('/api/register', {
		name,
		handle,
		email,
		password,
		password_confirmation: passwordConfirmation
	});

	if (Capacitor.isNativePlatform()) {
		await storeToken(data.token);
	}

	authState.user = data.user;
	authState.notice = null;
	authState.pendingTwoFactorChallenge = null;
	return data.user;
}

/** @param {string} email */
export async function forgotPassword(email) {
	return guestFetch('/api/forgot-password', { email });
}

/** @param {{ token: string, email: string, password: string, password_confirmation: string }} payload */
export async function resetPassword(payload) {
	return guestFetch('/api/reset-password', payload);
}

/**
 * @param {string} path
 * @param {{ method?: string, headers?: Record<string, string>, body?: BodyInit }} [options]
 *   Narrow on purpose: plain-object headers spread cleanly (HeadersInit's
 *   Headers/array forms don't), which the transport branches below rely on.
 * @param {typeof fetch} [fetchFn]
 */
export async function apiFetch(path, options = {}, fetchFn = fetch) {
	// Invariant: apiFetch never forces a Content-Type. JSON callers set it
	// themselves; FormData callers (avatar upload) must leave it unset so
	// the browser adds the multipart boundary.
	/** @type {Record<string, string>} */
	const headers = { Accept: 'application/json', ...options.headers };
	/** @type {RequestInit} */
	const opts = { ...options, headers };
	const method = (options.method || 'GET').toUpperCase();

	if (Capacitor.isNativePlatform()) {
		token = token ?? (await getStoredToken());
		if (token) {
			headers.Authorization = `Bearer ${token}`;
		}
	} else {
		opts.credentials = 'include';
		if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
			headers['X-XSRF-TOKEN'] = getCookie('XSRF-TOKEN') ?? '';
		}
	}

	const res = await fetchFn(`${API_BASE}${path}`, opts);

	// While logged in, any 401 means the credentials died server-side
	// (expired token, revoked session). authState.user is still null
	// during the initial fetchCurrentUser, which handles its own 401.
	if (res.status === 401 && authState.user) {
		await handleUnauthenticated();
	}

	return res;
}

// Called from the root +layout.js load(); pass load's own fetch so SvelteKit
// can track the request (and to silence its window.fetch warning in dev).
/** @param {typeof fetch} [fetchFn] */
export async function fetchCurrentUser(fetchFn = fetch) {
	if (!isAuthEnabled()) {
		authState.user = null;
		authState.loaded = true;
		return;
	}

	try {
		const res = await apiFetch('/api/user', {}, fetchFn);
		if (res.ok) {
			authState.user = await res.json();
		} else {
			// A 401 here with a stored token means the native token lapsed
			// while the app was closed: drop it and say why the user is
			// back at the login screen. Guests (no token) get no notice.
			if (res.status === 401 && token) {
				token = null;
				await clearStoredToken();
				authState.notice = 'Your session has expired. Please log in again.';
			}
			authState.user = null;
		}
	} catch {
		authState.user = null;
	} finally {
		authState.loaded = true;
	}
}

export async function resendVerification() {
	const res = await apiFetch('/api/email/verification-notification', { method: 'POST' });
	if (!res.ok && res.status !== 204) throw await parseError(res);
}

// currentPassword is required by the API only when the email is changing.
/**
 * @param {string} name
 * @param {string} handle
 * @param {string} email
 * @param {string} [currentPassword]
 */
export async function updateProfileInformation(name, handle, email, currentPassword = '') {
	const res = await apiFetch('/api/user/profile-information', {
		method: 'PUT',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			name,
			handle,
			email,
			...(currentPassword ? { current_password: currentPassword } : {})
		})
	});
	if (!res.ok) throw await parseError(res);
	const data = await res.json();
	authState.user = data.user;
	return data.user;
}

// `handle` is the bare handle (no leading @). The thrown ApiError carries
// status 404 for unknown handles so the profile page can tell "no such
// user" apart from other failures.
/** @param {string} handle */
export async function fetchProfile(handle) {
	const res = await apiFetch(`/api/profiles/${encodeURIComponent(handle)}`);
	if (!res.ok) throw await parseError(res);
	return (await res.json()).profile;
}

// One user gesture, one call: the caller hands over a (pre-downscaled,
// see #lib/avatar.js) image file and gets back the refreshed user.
/** @param {File} file */
export async function uploadAvatar(file) {
	const body = new FormData();
	body.append('avatar', file);
	const res = await apiFetch('/api/user/avatar', { method: 'POST', body });
	if (!res.ok) throw await parseError(res);
	const data = await res.json();
	authState.user = data.user;
	return data.user;
}

export async function removeAvatar() {
	const res = await apiFetch('/api/user/avatar', { method: 'DELETE' });
	if (!res.ok) throw await parseError(res);
	const data = await res.json();
	authState.user = data.user;
	return data.user;
}

/**
 * @param {string} currentPassword
 * @param {string} password
 * @param {string} passwordConfirmation
 */
export async function updatePassword(currentPassword, password, passwordConfirmation) {
	const res = await apiFetch('/api/user/password', {
		method: 'PUT',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			current_password: currentPassword,
			password,
			password_confirmation: passwordConfirmation
		})
	});
	if (!res.ok) throw await parseError(res);
	return res.json();
}

/** @param {string} currentPassword */
export async function deleteAccount(currentPassword) {
	const res = await apiFetch('/api/user', {
		method: 'DELETE',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ current_password: currentPassword })
	});
	if (!res.ok) throw await parseError(res);
	authState.user = null;
	token = null;
	await clearStoredToken();
	return res.json();
}

export async function fetchSessions() {
	const res = await apiFetch('/api/user/sessions');
	if (!res.ok) throw await parseError(res);
	return res.json();
}

/** @param {number} id */
export async function revokeToken(id) {
	const res = await apiFetch(`/api/user/sessions/tokens/${id}`, { method: 'DELETE' });
	if (!res.ok) throw await parseError(res);
	return res.json();
}

/** @param {string} id */
export async function revokeSession(id) {
	const res = await apiFetch(`/api/user/sessions/browser/${id}`, { method: 'DELETE' });
	if (!res.ok) throw await parseError(res);
	return res.json();
}

/** @param {string} currentPassword */
export async function logoutOtherSessions(currentPassword) {
	const res = await apiFetch('/api/user/sessions/logout-others', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ current_password: currentPassword })
	});
	if (!res.ok) throw await parseError(res);
	return res.json();
}
