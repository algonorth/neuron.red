/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { svelteTesting } from '@testing-library/svelte/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	server: {
		// The backend pins this origin (SANCTUM_STATEFUL_DOMAINS in .env and
		// allowed_origins in config/cors.php) — fail loudly if the port is
		// taken instead of drifting to another one and breaking cookie auth.
		port: 5180,
		strictPort: true
	},
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// Static build: `/` is prerendered to build/index.html for instant first
			// paint, while dynamic/auth SPA routes fall back to build/404.html on
			// GitHub Pages (Capacitor boots from index.html and routes client-side).
			adapter: adapter({ fallback: '404.html' })
		}),
		svelteTesting()
	],
	test: {
		environment: 'jsdom',
		include: ['src/**/*.test.{js,ts}'],
		setupFiles: ['./vitest-setup.js']
	}
});
