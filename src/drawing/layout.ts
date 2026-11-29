import { R1, VIEW_BOX } from "./constants";

/** A rectangle in SVG user units. */
export interface Box {
	x: number;
	y: number;
	w: number;
	h: number;
}

export interface Point {
	x: number;
	y: number;
}

/** Whether the parts sit side by side or one above the other. */
export type Orientation = "row" | "column";

/** Box around the rete, whose pointer reaches just inside the hour scale. */
export const RETE_BOX: Box = {
	x: -(R1 + 10),
	y: -(R1 + 10),
	w: 2 * (R1 + 10),
	h: 2 * (R1 + 10),
};

/** Extra space between the parts when they are apart. */
const GAP = 16;

/** Distance between the plate and rete centres when fully apart. */
const SPREAD = {
	row: VIEW_BOX.x + VIEW_BOX.w - RETE_BOX.x + GAP,
	column: VIEW_BOX.y + VIEW_BOX.h - RETE_BOX.y + GAP,
};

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
): SeparationLayout {
	const d = (SPREAD[orientation] * t) / 2;
	const row = orientation === "row";
	const plate = row ? { x: 0 - d, y: 0 } : { x: 0, y: 0 - d };
	const rete = row ? { x: d, y: 0 } : { x: 0, y: d };
	return {
		plate,
		rete,
		viewBox: union(shift(VIEW_BOX, plate), shift(RETE_BOX, rete)),
	};
}

/** The orientation that shows the separated parts largest in a frame of this size. */
export function bestOrientation(width: number, height: number): Orientation {
	const scale = (o: Orientation) => {
		const b = separationLayout(1, o).viewBox;
		return Math.min(width / b.w, height / b.h);
	};
	return scale("row") >= scale("column") ? "row" : "column";
}

export const viewBoxString = (b: Box) => `${b.x} ${b.y} ${b.w} ${b.h}`;
