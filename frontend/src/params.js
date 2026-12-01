import { defineParams } from '@sveltejs/kit/params';

// Matches profile URLs like /@howard — a literal @ followed by a handle
// (same shape the backend enforces: 3-20 chars, alnum start, then
// alnum/underscore/hyphen). Keeps /@... from swallowing real routes.
/** @param {string} param */
export function isHandleParam(param) {
	return /^@[a-zA-Z0-9][a-zA-Z0-9_-]{2,19}$/.test(param);
}

export const params = defineParams({
	handle: (param) => (isHandleParam(param) ? param : undefined)
});
