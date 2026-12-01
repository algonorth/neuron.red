// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}

	// Preline's runtime globals, declared with just the members this app
	// touches. Deliberately not Preline's own types: those .d.ts files
	// reference optional packages (e.g. vanilla-calendar-pro) that aren't
	// installed, and importing them breaks svelte-check.
	interface Window {
		HSStaticMethods?: { autoInit: (collection?: string | string[]) => void };
		HSOverlay?: { close: (el: HTMLElement) => void };
	}
}

export {};
