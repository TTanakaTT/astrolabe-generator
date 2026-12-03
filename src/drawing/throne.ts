import { cos, round2 as n, sin } from "../astro/math";
import { ROUT } from "./constants";
import { circlePath } from "./svg";

/** Half the width of the throne's top, and the height of its centre. */
const W = 21;
const YC = -ROUT - 25;
/** The hole cut through the throne, that the shackle passes through. */
const HOLE_Y = YC - 12;
const HOLE_R = 4.4;
/** Thickness of the wire the shackle and the ring are bent from. */
const WIRE = 4;
/**
 * The shackle: a small loop through the hole, standing at right angles to
 * the throne, so that it is seen edge on, as a bar from the hole up past
 * the throne's top edge.
 */
const SHACKLE_TOP = HOLE_Y - 22.5;
/**
 * The ring, hung from the shackle at right angles to it, so that it is seen
 * face on: its lowest wire rests inside the shackle's top bend. At full size
 * it is big enough to put a finger through, and hangs from the shackle
 * loosely enough to swing. Each function below takes the ring's size,
 * `ring`, as a fraction of that.
 */
const RING_R = 38;
const ringRadius = (ring: number) => RING_R * ring;
const ringY = (ring: number) => SHACKLE_TOP + 2 * WIRE - ringRadius(ring);
/** Room left above the ring, in drawing units. */
const ABOVE_RING = 5.5;

/** Height of the throne, with the shackle and the ring, above the rim. */
export const throneHeight = (ring = 1) =>
	-(ringY(ring) - ringRadius(ring)) - ROUT + ABOVE_RING;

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

/** The throne with its hole cut through it (fill with the even-odd rule). */
export const throneWithHole = () =>
	throneOutline() + circlePath(0, HOLE_Y, HOLE_R);

/** The shackle seen edge on: a bar of wire, rounded at both ends. */
export function shackleOutline(): string {
	const r = WIRE / 2;
	const top = SHACKLE_TOP + r;
	const bottom = HOLE_Y + 0.4;
	return (
		`M${-r},${n(top)}A${r},${r} 0 0 1 ${r},${n(top)}V${n(bottom)}` +
		`A${r},${r} 0 0 1 ${-r},${n(bottom)}Z`
	);
}

/** The ring seen face on, a loop of wire (fill with the even-odd rule). */
export const ringOutline = (ring = 1) =>
	circlePath(0, ringY(ring), ringRadius(ring)) +
	circlePath(0, ringY(ring), ringRadius(ring) - WIRE);

/** Where the hole is, and how big: its centre's height and its radius. */
export const THRONE_HOLE = { y: HOLE_Y, r: HOLE_R } as const;

/** Top of the shackle, where the ring hangs. */
export const SHACKLE = { top: SHACKLE_TOP, wire: WIRE } as const;

/**
 * Outlines of the fixed pieces of the instrument as it lies: the mater, and
 * with `throne` the throne with its hole, the shackle and the ring.
 */
export function instrumentOutline(throne: boolean, ring = 1): string[] {
	const mater = circlePath(0, 0, ROUT);
	if (!throne) return [mater];
	return [mater, throneWithHole(), shackleOutline(), ringOutline(ring)];
}

/** What the light gives the throne, the shackle and the ring in colour. */
export interface ThroneLight {
	/** The bevel round the edge of a piece with this outline. */
	bevel: (silhouette: string, id: string) => string;
	/** The shadow the shackle casts on the throne. */
	shackleShadow: (silhouette: string) => string;
}

/**
 * The suspension throne (kursi) at the top of the instrument, with the
 * shackle through the hole cut in it and the ring hung from the shackle; in
 * colour, with `light`, the bevels of their edges and the shackle's shadow
 * on the throne. The two loops stand at right angles to each other, as on a
 * real instrument: the shackle, seen edge on, lies over the throne's face
 * and over the ring's wire where the ring passes through it.
 */
export function throneSvg(light?: ThroneLight, ringSize = 1): string {
	const throne = throneWithHole();
	const shackle = shackleOutline();
	const ring = ringOutline(ringSize);
	const sil = (d: string) => `<path class="sil" d="${d}"/>`;
	const face = "throne-face";
	return (
		`<g id="throne"><defs><clipPath id="${face}"><path clip-rule="evenodd" d="${throne}"/></clipPath></defs>` +
		`<path class="n m-ring" d="${ring}"/>` +
		(light ? light.bevel(sil(ring), "bv-ring") : "") +
		`<path class="k m-throne" d="${throne}"/>` +
		(light ? light.bevel(sil(throne), "bv-throne") : "") +
		(light
			? `<g clip-path="url(#${face})">${light.shackleShadow(sil(shackle))}</g>`
			: "") +
		`<path class="n m-ring" d="${shackle}"/>` +
		(light ? light.bevel(sil(shackle), "bv-shackle") : "") +
		"</g>"
	);
}
