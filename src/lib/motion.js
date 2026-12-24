/**
 * A note that has just been added arrives lit and settles into the card. Only
 * opacity and colour change, so it needs no reduced-motion variant.
 */
export function arrive(_node, { duration = 900 } = {}) {
	return {
		duration,
		css: (t) =>
			`opacity: ${Math.min(1, t * 4)}; background-color: color-mix(in srgb, var(--goldtint) ${(1 - t * t) * 100}%, transparent)`
	};
}
