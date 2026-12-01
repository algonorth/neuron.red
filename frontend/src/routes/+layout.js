import { fetchCurrentUser } from '#lib/api.js';

// Default to client-only SPA rendering for dynamic/auth routes;
// individual public routes (like /) opt into SSR + prerendering.
export const ssr = false;

// Resolve auth state as part of SvelteKit's load lifecycle, not onMount.
// With ssr disabled, SvelteKit still waits for load() before mounting any
// component — so the tree never paints with a stale/guessed authState.user
// on first load or full refresh, unlike a fetch fired from onMount.
/** @type {import('./$types').LayoutLoad} */
export async function load({ fetch }) {
	if (typeof window !== 'undefined') {
		await fetchCurrentUser(fetch);
	}
}
