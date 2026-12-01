/**
 * @typedef {Object} AuthUser Shape of the backend's user JSON (GET /api/user).
 * @property {number} id
 * @property {string} name
 * @property {string} handle
 * @property {string} email
 * @property {string | null} email_verified_at
 * @property {string | null} avatar_url
 * @property {string | null} [two_factor_confirmed_at]
 */

export const authState = $state({
	user: /** @type {AuthUser | null} */ (null),
	loaded: false,
	// One-shot message shown on the login screen after a forced logout
	// (e.g. an expired token); cleared on the next successful login.
	notice: /** @type {string | null} */ (null),
	// Short-lived mobile 2FA challenge token kept in memory (never in the URL)
	// between /login and /two-factor-challenge.
	pendingTwoFactorChallenge: /** @type {string | null} */ (null)
});
