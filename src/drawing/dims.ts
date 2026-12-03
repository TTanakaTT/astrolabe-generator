import type { AstrolabeState } from "../state/types";
import { RIM, ROUT, W_DEG, W_HOUR } from "./constants";
import { throneHeight } from "./throne";

/** A rectangle in SVG user units. */
export interface Box {
	x: number;
	y: number;
	w: number;
	h: number;
}

/**
 * Radii on the front. The outer diameter is fixed; a scale left off the limb
 * gives its width to the plate, so the plate grows rather than leaving a gap.
 */
export interface FrontDims {
	/** Radius of the plate (its outer declination circle). */
	R: number;
	/** Outer edge of the hour ring; equal to R without one. */
	R1: number;
	/** Outer edge of the degree ring, just inside the rim. */
	R2: number;
	/**
	 * How far the rule and the rete's index pointer reach: across the
	 * innermost scale on the limb, or to the plate's edge without scales.
	 */
	reach: number;
}

export function frontDims(
	st: Pick<AstrolabeState, "hourStyle" | "degStyle">,
): FrontDims {
	const R2 = ROUT - RIM;
	const R1 = R2 - (st.degStyle === "none" ? 0 : W_DEG);
	const R = R1 - (st.hourStyle === "none" ? 0 : W_HOUR);
	return { R, R1, R2, reach: R1 > R ? R1 : R2 };
}

/**
 * The drawing's frame: the instrument, and the throne above it when shown,
 * with its ring at the size `ring` (see `throneSvg`).
 */
export function frameBox(throne: boolean, ring = 1): Box {
	const top = ROUT + (throne ? throneHeight(ring) : 0) + 10;
	return { x: -(ROUT + 10), y: -top, w: 2 * (ROUT + 10), h: top + ROUT + 10 };
}

/** Box around the rete, whose index pointer reaches to `reach`. */
export function reteBox(reach: number): Box {
	const r = reach + 10;
	return { x: -r, y: -r, w: 2 * r, h: 2 * r };
}
