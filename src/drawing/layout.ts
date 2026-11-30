import type { Box } from "./dims";

export type { Box } from "./dims";

export interface Point {
	x: number;
	y: number;
}

/** Whether the parts sit side by side or one above the other. */
export type Orientation = "row" | "column";

/** Frames of the two parts that come apart. */
export interface PartFrames {
	/** Frame of the plate on the mater, with the throne when shown. */
	plate: Box;
	/** Frame of the rete. */
	rete: Box;
}

/** Extra space between the parts when they are apart. */
const GAP = 16;

export interface SeparationLayout {
	/** Offset of the plate (and the rule lying on it). */
	plate: Point;
	/** Offset of the rete. */
	rete: Point;
	/** View box that holds both parts. */
	viewBox: Box;
}

const shift = (b: Box, p: Point): Box => ({ ...b, x: b.x + p.x, y: b.y + p.y });

function union(a: Box, b: Box): Box {
	const x = Math.min(a.x, b.x);
	const y = Math.min(a.y, b.y);
	return {
		x,
		y,
		w: Math.max(a.x + a.w, b.x + b.w) - x,
		h: Math.max(a.y + a.h, b.y + b.h) - y,
	};
}

/**
 * Where the plate and rete sit as the rete is taken off: `t` runs from 0
 * (rete lying on the plate) to 1 (fully apart). Both parts move by the same
 * amount in opposite directions.
 */
export function separationLayout(
	t: number,
	orientation: Orientation,
	frames: PartFrames,
): SeparationLayout {
	const { plate: pf, rete: rf } = frames;
	const row = orientation === "row";
	const spread = row ? pf.x + pf.w - rf.x + GAP : pf.y + pf.h - rf.y + GAP;
	const d = (spread * t) / 2;
	const plate = row ? { x: 0 - d, y: 0 } : { x: 0, y: 0 - d };
	const rete = row ? { x: d, y: 0 } : { x: 0, y: d };
	return {
		plate,
		rete,
		viewBox: union(shift(pf, plate), shift(rf, rete)),
	};
}

/** The orientation that shows the separated parts largest in a frame of this size. */
export function bestOrientation(
	width: number,
	height: number,
	frames: PartFrames,
): Orientation {
	const scale = (o: Orientation) => {
		const b = separationLayout(1, o, frames).viewBox;
		return Math.min(width / b.w, height / b.h);
	};
	return scale("row") >= scale("column") ? "row" : "column";
}

export const viewBoxString = (b: Box) => `${b.x} ${b.y} ${b.w} ${b.h}`;
