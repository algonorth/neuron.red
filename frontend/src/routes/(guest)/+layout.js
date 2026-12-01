import { redirect } from '@sveltejs/kit';
import { isAuthEnabled } from '#lib/api.js';
import { authState } from '#lib/stores/auth.svelte.js';

// Route-group guard: everything under (guest) is for logged-out users
// only (login, register, password reset, 2FA challenge). In static-only mode
// (no API configured) or for a logged-in user, land back on the app instead.
/** @type {import('./$types').LayoutLoad} */
export async function load({ parent }) {
	if (!isAuthEnabled()) redirect(307, '/');
	await parent();
	if (authState.user) redirect(307, '/');
}
