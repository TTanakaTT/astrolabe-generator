/**
 * Numbers shown on a barrel counter: a row of drums, one per digit, with a
 * fixed number of places before and after the point and leading zeros, as on
 * a mechanical counter.
 */

/** Places after the point for values that move in steps of `step`. */
export function decimalsOf(step: number): number {
	if (step >= 1) return 0;
	return Math.max(0, Math.round(-Math.log10(step)));
}

/** Places before the point needed for any value from `min` to `max`. */
export function placesFor(min: number, max: number): number {
	const largest = Math.floor(Math.max(Math.abs(min), Math.abs(max)));
	return String(largest).length;
}

/**
 * The characters shown on the drums for what has been typed (or for a
 * value): its size, rounded to `decimals` places and padded with zeros to
 * `places` before the point. Anything that is not yet a number shows zeros.
 */
export function drumText(text: string, places: number, decimals: number) {
	const v = Math.abs(Number.parseFloat(text));
	const size = Number.isFinite(v) ? v : 0;
	const fixed = size.toFixed(decimals);
	const [whole, part] = fixed.split(".");
	const padded = whole.padStart(places, "0").slice(-places);
	return part === undefined ? padded : `${padded}.${part}`;
}

/**
 * Whether typed text still fits the drums: no more places before the point
 * than there are drums for (leading zeros aside), nor after it.
 */
export function fitsDrums(
	text: string,
	places: number,
	decimals: number,
): boolean {
	const [whole = "", part = ""] = text.replace(/^-/, "").split(".");
	return (
		whole.replace(/^0+(?=\d)/, "").length <= places && part.length <= decimals
	);
}
