// Registers jest-dom's matchers (toBeInTheDocument, …) with vitest's expect.
import '@testing-library/jest-dom/vitest';

// jsdom doesn't implement the Web Animations API that Svelte 5 transitions use.
if (typeof Element !== 'undefined' && !Element.prototype.animate) {
	Element.prototype.animate = function () {
		let cancelled = false;
		const anim = {
			onfinish: /** @type {(() => void) | null} */ (null),
			oncancel: /** @type {(() => void) | null} */ (null),
			cancel() {
				cancelled = true;
			},
			finish() {
				if (!cancelled) anim.onfinish?.();
			},
			finished: Promise.resolve()
		};
		queueMicrotask(() => {
			if (!cancelled) anim.onfinish?.();
		});
		return /** @type {any} */ (anim);
	};
}
