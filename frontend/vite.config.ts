/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { svelteTesting } from '@testing-library/svelte/vite';
import { defineConfig, loadEnv, type Plugin } from 'vite';

// A production build without VITE_API_BASE would silently ship pointing at
// http://localhost:8180 (see src/lib/api.js). Fail the build instead; the escape
// hatch is deliberately not VITE_-prefixed so it can't leak into the bundle
// and must be an intentional, build-time-only choice. The throw lives in
// buildStart (not config load) because `svelte-kit sync` also resolves this
// config with build/production defaults and must not die on it.
function requireApiBase(command: string, mode: string): Plugin {
	return {
		name: 'require-api-base',
		buildStart() {
			if (command !== 'build' || mode !== 'production') return;
			const fileEnv = loadEnv(mode, process.cwd(), 'VITE_');
			const apiBase = process.env.VITE_API_BASE || fileEnv.VITE_API_BASE;
			if (!apiBase && process.env.ALLOW_DEFAULT_API_BASE !== '1') {
				throw new Error(
					'Production build without VITE_API_BASE — the app would ship pointing at ' +
						'http://localhost:8180. Set VITE_API_BASE to the deployed API origin (in frontend/.env ' +
						'or the environment), or set ALLOW_DEFAULT_API_BASE=1 to build with the dev default ' +
						'on purpose (e.g. CI packaging checks).'
				);
			}
		}
	};
}

export default defineConfig(({ command, mode }) => ({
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

			// Static SPA build: Capacitor packages the build/ directory and
			// needs index.html as the client-side routing fallback.
			adapter: adapter({ fallback: 'index.html' })
		}),
		svelteTesting(),
		requireApiBase(command, mode)
	],
	test: {
		environment: 'jsdom',
		include: ['src/**/*.test.{js,ts}'],
		setupFiles: ['./vitest-setup.js']
	}
}));
