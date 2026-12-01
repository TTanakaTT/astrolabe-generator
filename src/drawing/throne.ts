import { cos, round2 as n, sin } from "../astro/math";
import { ROUT } from "./constants";
import { circ, ringPath } from "./svg";

/** Outline of the throne, from where it meets the rim. */
export function throneOutline(): string {
	const a = 14;
	const xb = ROUT * sin(a);
	const yb = -ROUT * cos(a);
	const w = 21;
	const yc = -ROUT - 25;
	return (
		`M${n(-xb)},${n(yb)}C${n(-xb * 0.5)},${n(yb - 5)} ${n(-w - 5)},${n(yc + 15)} ${n(-w)},${n(yc)}` +
		`A${w},${w} 0 0 1 ${w},${n(yc)}C${n(w + 5)},${n(yc + 15)} ${n(xb * 0.5)},${n(yb - 5)} ${n(xb)},${n(yb)}Z`
	);
}

/**
 * The suspension throne (kursi) and the ring hung from it, at the top of the
 * instrument. With `shadow`, the shadow they cast on the surface below is
 * drawn under them.
 */
export function throneSvg(shadow = false): string {
	const w = 21;
	const yc = -ROUT - 25;
	const d = throneOutline();
	const di = `M${n(-w + 6)},${n(yc + 4)}A${w - 6},${w - 6} 0 0 1 ${n(w - 6)},${n(yc + 4)}`;
	const ringY = yc - w - 3;
	const ring = ringPath(0, ringY, 10, 6.8);
	const cast = shadow
		? `<g transform="translate(3 4)" opacity="0.3"><path class="sil" d="${d}"/><path class="sil" d="${ring}"/></g>`
		: "";
	return (
		`<g id="throne">${cast}<path class="k m-throne" d="${d}"/><path class="t" d="${di}"/>` +
		circ(0, yc - 8, 4.2, "n hole") +
		`<path class="n m-ring" d="${ring}"/>` +
		circ(0, ringY, 10, "k") +
		"</g>"
	);
}
