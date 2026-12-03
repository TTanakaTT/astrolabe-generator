import { cos, round2 as n, sin } from "../astro/math";
import { ROUT } from "./constants";
import { circ, circlePath, ringPath } from "./svg";

/** Half the width of the throne's top, and the height of its centre. */
const W = 21;
const YC = -ROUT - 25;
/** Centre and outer radius of the ring hung from the throne. */
const RING_Y = YC - W - 3;
const RING_R = 10;

/** Outline of the throne, from where it meets the rim. */
export function throneOutline(): string {
	const a = 14;
	const xb = ROUT * sin(a);
	const yb = -ROUT * cos(a);
	const w = W;
	const yc = YC;
	return (
		`M${n(-xb)},${n(yb)}C${n(-xb * 0.5)},${n(yb - 5)} ${n(-w - 5)},${n(yc + 15)} ${n(-w)},${n(yc)}` +
		`A${w},${w} 0 0 1 ${w},${n(yc)}C${n(w + 5)},${n(yc + 15)} ${n(xb * 0.5)},${n(yb - 5)} ${n(xb)},${n(yb)}Z`
	);
}

/**
 * Outlines of the fixed pieces of the instrument as it lies: the mater, and
 * with `throne` the throne and the ring hung from it, whose hole shows
 * through.
 */
export function instrumentOutline(throne: boolean): string[] {
	const mater = circlePath(0, 0, ROUT);
	if (!throne) return [mater];
	return [mater, throneOutline(), ringPath(0, RING_Y, RING_R, RING_R - 3.2)];
}

/**
 * The suspension throne (kursi) and the ring hung from it, at the top of the
 * instrument.
 */
export function throneSvg(): string {
	const d = throneOutline();
	const di = `M${n(-W + 6)},${n(YC + 4)}A${W - 6},${W - 6} 0 0 1 ${n(W - 6)},${n(YC + 4)}`;
	const ring = ringPath(0, RING_Y, RING_R, RING_R - 3.2);
	return (
		`<g id="throne"><path class="k m-throne" d="${d}"/><path class="t" d="${di}"/>` +
		circ(0, YC - 8, 4.2, "n hole") +
		`<path class="n m-ring" d="${ring}"/>` +
		circ(0, RING_Y, RING_R, "k edge") +
		"</g>"
	);
}
