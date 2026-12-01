import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Mutable platform flag the @capacitor/core mock reads, hoisted so the
// mock factory (which vitest lifts above the imports) can close over it.
const capacitor = vi.hoisted(() => ({ platform: 'web' }));

vi.mock('@capacitor/core', () => ({
	Capacitor: {
		getPlatform: () => capacitor.platform,
		isNativePlatform: () => capacitor.platform !== 'web'
	},
	// @capacitor/preferences calls this at import time (via tokenStorage.js).
	registerPlugin: () => ({})
}));

vi.mock('$app/navigation', () => ({
	goto: vi.fn()
}));

import {
	ApiError,
	apiFetch,
	asApiError,
	fetchCurrentUser,
	isAuthEnabled,
	logout,
	parseError,
	resolveApiBase
} from './api.js';
import { authState } from './stores/auth.svelte.js';

beforeEach(() => {
	capacitor.platform = 'web';
});

afterEach(() => {
	vi.unstubAllEnvs();
});

describe('resolveApiBase', () => {
	it('prefers the VITE_API_BASE build-time override on any platform', () => {
		vi.stubEnv('VITE_API_BASE', 'https://api.example.com');
		capacitor.platform = 'android';
		expect(resolveApiBase()).toBe('https://api.example.com');
	});

	it('routes the Android emulator to the host via 10.0.2.2', () => {
		capacitor.platform = 'android';
		expect(resolveApiBase()).toBe('http://10.0.2.2:8180');
	});

	it('defaults to the Sail backend on web', () => {
		expect(resolveApiBase()).toBe('http://localhost:8180');
	});
});

describe('isAuthEnabled & static-only mode', () => {
	afterEach(() => {
		authState.user = null;
		authState.loaded = false;
	});

	it('disables auth when VITE_API_BASE is unset or blank', () => {
		vi.stubEnv('VITE_API_BASE', '');
		expect(isAuthEnabled()).toBe(false);
		vi.stubEnv('VITE_API_BASE', '   ');
		expect(isAuthEnabled()).toBe(false);
	});

	it('enables auth when VITE_API_BASE is configured', () => {
		vi.stubEnv('VITE_API_BASE', 'https://api.neuron.red');
		expect(isAuthEnabled()).toBe(true);
	});

	it('skips the /api/user fetch when auth is disabled', async () => {
		vi.stubEnv('VITE_API_BASE', '');
		const fetchSpy = vi.fn();

		await fetchCurrentUser(fetchSpy);

		expect(fetchSpy).not.toHaveBeenCalled();
		expect(authState.user).toBeNull();
		expect(authState.loaded).toBe(true);
	});
});

describe('parseError', () => {
	/** @param {unknown} body @param {number} status */
	const jsonResponse = (body, status) =>
		new Response(JSON.stringify(body), {
			status,
			headers: { 'Content-Type': 'application/json' }
		});

	it('surfaces the first field error over the top-level message', async () => {
		const err = await parseError(
			jsonResponse(
				{
					message: 'The given data was invalid.',
					errors: { email: ['Email is taken.', 'Second message.'], name: ['Name is required.'] }
				},
				422
			)
		);
		expect(err).toBeInstanceOf(ApiError);
		expect(err.message).toBe('Email is taken.');
		expect(err.errors).toEqual({
			email: ['Email is taken.', 'Second message.'],
			name: ['Name is required.']
		});
		expect(err.status).toBe(422);
	});

	it('falls back to the message when there is no error bag', async () => {
		const err = await parseError(jsonResponse({ message: 'Too many requests.' }, 429));
		expect(err.message).toBe('Too many requests.');
		expect(err.errors).toEqual({});
		expect(err.status).toBe(429);
	});

	it('returns a generic ApiError with an empty bag for a non-JSON body', async () => {
		const err = await parseError(new Response('<html>upstream exploded</html>', { status: 502 }));
		expect(err).toBeInstanceOf(ApiError);
		expect(err.message).toBe('Request failed');
		expect(err.errors).toEqual({});
		expect(err.status).toBe(502);
	});
});

describe('asApiError', () => {
	it('passes an ApiError through untouched', () => {
		const original = new ApiError('Nope', { field: ['bad'] }, 422);
		expect(asApiError(original)).toBe(original);
	});

	it('wraps a foreign Error, keeping its message', () => {
		const wrapped = asApiError(new TypeError('Failed to fetch'));
		expect(wrapped).toBeInstanceOf(ApiError);
		expect(wrapped.message).toBe('Failed to fetch');
		expect(wrapped.errors).toEqual({});
	});

	it('wraps non-Error throws in a generic ApiError', () => {
		const wrapped = asApiError('boom');
		expect(wrapped).toBeInstanceOf(ApiError);
		expect(wrapped.message).toBe('Request failed');
	});
});

describe('auth hardening', () => {
	afterEach(() => {
		vi.restoreAllMocks();
		authState.user = null;
		authState.pendingTwoFactorChallenge = null;
	});

	it('omits the Authorization header on native when no token is stored', async () => {
		capacitor.platform = 'android';
		const fetchSpy = vi.fn().mockResolvedValue(new Response('{}', { status: 401 }));

		await apiFetch('/api/user', {}, fetchSpy);

		const [, opts] = fetchSpy.mock.calls[0];
		expect(opts.headers.Authorization).toBeUndefined();
	});

	it('clears local auth state even when the logout request throws', async () => {
		authState.user = {
			id: 1,
			name: 'Alice',
			handle: 'alice',
			email: 'alice@example.com',
			email_verified_at: null,
			avatar_url: null
		};
		authState.pendingTwoFactorChallenge = 'secret-challenge';
		vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('offline'));

		await expect(logout()).rejects.toThrow('offline');
		expect(authState.user).toBeNull();
		expect(authState.pendingTwoFactorChallenge).toBeNull();
	});
});
