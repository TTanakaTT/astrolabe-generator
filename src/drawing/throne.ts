import { cos, round2 as n, sin } from "../astro/math";
import { ROUT } from "./constants";
import { circlePath } from "./svg";

/** Half the width of the throne's top, and the height of its centre. */
const W = 21;
const YC = -ROUT - 25;
/** The hole cut through the throne, that the ring is threaded through. */
const HOLE_Y = YC - 12;
const HOLE_R = 3.6;
/** Outer and inner radii of the ring (a wire 2.8 thick), and its centre. */
const RING_R = 12;
const RING_IN = 9.2;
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

/** The throne with its hole cut through it (fill with the even-odd rule). */
export const throneWithHole = () =>
	throneOutline() + circlePath(0, HOLE_Y, HOLE_R);

/** The ring, a loop of wire (fill with the even-odd rule). */
export const ringOutline = () =>
	circlePath(0, RING_Y, RING_R) + circlePath(0, RING_Y, RING_IN);

/** Where the hole is, and how big: its centre's height and its radius. */
export const THRONE_HOLE = { y: HOLE_Y, r: HOLE_R } as const;

/**
 * Outlines of the fixed pieces of the instrument as it lies: the mater, and
 * with `throne` the throne, with its hole, and the ring threaded through it.
 */
export function instrumentOutline(throne: boolean): string[] {
	const mater = circlePath(0, 0, ROUT);
	if (!throne) return [mater];
	return [mater, throneWithHole(), ringOutline()];
}

/** What the light gives the throne and the ring in colour. */
export interface ThroneLight {
	/** The bevel round the edge of a piece with this outline. */
	bevel: (silhouette: string, id: string) => string;
	/** The shadow the ring casts on the throne. */
	ringShadow: (silhouette: string) => string;
}

/**
 * The suspension throne (kursi) with the ring threaded through the hole cut
 * in it, at the top of the instrument; in colour, with `light`, the bevels
 * of their edges and the ring's shadow on the throne.
 *
 * The ring lies flat with its lowest point in the hole. Its left side runs
 * over the face of the throne down into the hole; its right side comes up
 * from the hole under the throne and out past its top edge. So the ring is
 * drawn whole under the throne, showing through the hole and beyond the
 * edge, and its left side again over the throne.
 */
export function throneSvg(light?: ThroneLight): string {
	const throne = throneWithHole();
	const ring = ringOutline();
	const sil = (d: string) => `<path class="sil" d="${d}"/>`;
	const ringPiece =
		`<path class="n m-ring" d="${ring}"/>` +
		(light ? light.bevel(sil(ring), "bv-ring") : "");
	// The face of the throne, less the hole, and the left of the ring.
	const face = "throne-face";
	const left = "throne-left";
	const clips =
		`<defs><clipPath id="${face}"><path clip-rule="evenodd" d="${throne}"/></clipPath>` +
		`<clipPath id="${left}"><rect x="${-RING_R - 4}" y="${n(RING_Y - RING_R - 4)}" width="${RING_R + 4}" height="${2 * RING_R + 8}"/></clipPath></defs>`;
	const over = (markup: string) => `<g clip-path="url(#${left})">${markup}</g>`;
	return (
		`<g id="throne">${clips}${ringPiece}` +
		`<path class="k m-throne" d="${throne}"/>` +
		(light ? light.bevel(sil(throne), "bv-throne") : "") +
		`<g clip-path="url(#${face})">` +
		(light ? light.ringShadow(over(sil(ring))) : "") +
		// The same ring again, using the masks of its bevel drawn below.
		over(ringPiece.replace(/<defs>.*?<\/defs>/, "")) +
		"</g></g>"
	);
}
