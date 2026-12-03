import { cos, round2 as n, sin } from "../astro/math";
import { ROUT } from "./constants";
import { circ, circlePath } from "./svg";

/** Half the width of the throne's top, and the height of its centre. */
const W = 21;
const YC = -ROUT - 25;
/** The hole through the throne that the ring hangs from. */
const HOLE_Y = YC - 11;
const HOLE_R = 5.2;
/** Outer and inner radii of the ring, and its centre. */
const RING_R = 11;
const RING_IN = 8.8;
const RING_Y = HOLE_Y - (RING_R + RING_IN) / 2;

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
 * Outline of the ring as it shows: from the hole, where it passes through
 * the throne, round over the throne's top and back to the hole.
 */
export function ringOutline(): string {
	const x = Math.sqrt(RING_R ** 2 - (HOLE_Y - RING_Y) ** 2);
	return (
		`M${n(-x)},${n(HOLE_Y)}A${RING_R},${RING_R} 0 1 1 ${n(x)},${n(HOLE_Y)}Z` +
		circlePath(0, RING_Y, RING_IN)
	);
}

/**
 * Outlines of the fixed pieces of the instrument as it lies: the mater, and
 * with `throne` the throne and the ring hung from it.
 */
export function instrumentOutline(throne: boolean): string[] {
	const mater = circlePath(0, 0, ROUT);
	if (!throne) return [mater];
	return [mater, throneOutline(), ringOutline()];
}

/** What the light gives the throne and the ring in colour. */
export interface ThroneLight {
	/** The bevel round the edge of a piece with this outline. */
	bevel: (silhouette: string, id: string) => string;
	/** The ring's shadow on the throne. */
	ringShadow: (silhouette: string) => string;
}

/**
 * The suspension throne (kursi) and the ring hung through the hole in it,
 * at the top of the instrument; in colour, with `light`, the bevels of
 * their edges and the ring's shadow on the throne.
 */
export function throneSvg(light?: ThroneLight): string {
	const d = throneOutline();
	const ring = ringOutline();
	const sil = (path: string) => `<path class="sil" d="${path}"/>`;
	return (
		`<g id="throne"><path class="k m-throne" d="${d}"/>` +
		(light ? light.bevel(sil(d), "bv-throne") : "") +
		circ(0, HOLE_Y, HOLE_R, "n hole") +
		(light ? light.ringShadow(sil(ring)) : "") +
		`<path class="n m-ring" d="${ring}"/>` +
		(light ? light.bevel(sil(ring), "bv-ring") : "") +
		"</g>"
	);
}
