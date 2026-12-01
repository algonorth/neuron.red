import { redirect } from '@sveltejs/kit';
import { authState } from '#lib/stores/auth.svelte.js';

// Route-group guard: everything under (app) requires a logged-in user.
// The root layout's load() resolves authState before parent() settles,
// so this never races the initial /api/user fetch.
/** @type {import('./$types').LayoutLoad} */
export async function load({ parent }) {
	await parent();
	if (!authState.user) redirect(307, '/login');
}
