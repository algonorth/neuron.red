import { redirect } from '@sveltejs/kit';
import { isAuthEnabled } from '#lib/api.js';
import { authState } from '#lib/stores/auth.svelte.js';

// Route-group guard: everything under (app) requires a logged-in user.
// In static-only mode (no API configured), return to the sleep studio.
// The root layout's load() resolves authState before parent() settles,
// so this never races the initial /api/user fetch.
/** @type {import('./$types').LayoutLoad} */
export async function load({ parent }) {
	if (!isAuthEnabled()) redirect(307, '/');
	await parent();
	if (!authState.user) redirect(307, '/login');
}
