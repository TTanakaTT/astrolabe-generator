import { clamp } from "../../astro/math";

/**
 * How far a scrolled box has been moved, from 0 at the top to 1 at the
 * bottom; null when its content fits and there is nothing to scroll.
 */
export function scrollFraction(
	scrollTop: number,
	scrollHeight: number,
	clientHeight: number,
): number | null {
	const range = scrollHeight - clientHeight;
	if (range < 1) return null;
	return clamp(scrollTop / range, 0, 1);
}

/**
 * The scroll offset for a slider whose top edge is `top` along a slot it can
 * travel `travel` along, when the box scrolls over `range`.
 */
export function scrollForSlider(
	top: number,
	travel: number,
	range: number,
): number {
	if (travel <= 0 || range <= 0) return 0;
	return clamp(top / travel, 0, 1) * range;
}
