import { redirect } from '@sveltejs/kit';
import { authState } from '#lib/stores/auth.svelte.js';

// Route-group guard: everything under (guest) is for logged-out users
// only (register, password reset, 2FA challenge) — a logged-in user
// lands back on the app instead.
/** @type {import('./$types').LayoutLoad} */
export async function load({ parent }) {
	await parent();
	if (authState.user) redirect(307, '/');
}
