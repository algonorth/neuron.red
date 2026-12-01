import { fetchCurrentUser } from '#lib/api.js';

export const ssr = false;

// Resolve auth state as part of SvelteKit's load lifecycle, not onMount.
// With ssr disabled, SvelteKit still waits for load() before mounting any
// component — so the tree never paints with a stale/guessed authState.user
// on first load or full refresh, unlike a fetch fired from onMount.
/** @type {import('./$types').LayoutLoad} */
export async function load({ fetch }) {
	await fetchCurrentUser(fetch);
}
