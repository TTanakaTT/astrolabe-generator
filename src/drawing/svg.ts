import { cos, round2 as n, type Point, sin } from "../astro/math";

/** SVG string builders. Class names map to stroke styles defined in `style.ts`. */

export const esc = (s: string | number) =>
	String(s).replace(
		/[&<>"]/g,
		(c) =>
			({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string,
	);

/** Polar to Cartesian; `th` is measured clockwise from the top. */
export const polar = (r: number, th: number): Point => [
	r * sin(th),
	-r * cos(th),
];

export const line = (x1: number, y1: number, x2: number, y2: number, c = "t") =>
	`<line class="${c}" x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}"/>`;

export const seg = (a: Point, b: Point, c?: string) =>
	line(a[0], a[1], b[0], b[1], c);

export const circ = (cx: number, cy: number, r: number, c = "t") =>
	`<circle class="${c}" cx="${n(cx)}" cy="${n(cy)}" r="${n(Math.abs(r))}"/>`;

export const tick = (r1: number, r2: number, th: number, c = "t") =>
	seg(polar(r1, th), polar(r2, th), c);

export const poly = (pts: Point[], c = "t") =>
	pts.length < 2
		? ""
		: `<polyline class="${c}" points="${pts.map((p) => `${n(p[0])},${n(p[1])}`).join(" ")}"/>`;

export interface TextOptions {
	anchor?: "start" | "middle" | "end";
	rot?: number;
	halo?: boolean;
	cls?: string;
}

export function text(
	x: number,
	y: number,
	str: string | number,
	size: number,
	o: TextOptions = {},
) {
	const cls = [o.halo ? "halo" : "", o.cls ?? ""].join(" ").trim();
	return (
		`<text x="${n(x)}" y="${n(y)}" font-size="${n(size)}" text-anchor="${o.anchor ?? "middle"}" dominant-baseline="central"` +
		(o.rot ? ` transform="rotate(${n(o.rot)} ${n(x)} ${n(y)})"` : "") +
		(cls ? ` class="${cls}"` : "") +
		`>${esc(str)}</text>`
	);
}

/** Text placed on a circle and rotated to follow it. */
export const textAt = (
	r: number,
	th: number,
	str: string | number,
	size: number,
	o: TextOptions = {},
) => {
	const p = polar(r, th);
	return text(p[0], p[1], str, size, { rot: th, ...o });
};

export const circlePath = (cx: number, cy: number, r: number) =>
	`M${n(cx + r)},${n(cy)}A${n(r)},${n(r)} 0 1 0 ${n(cx - r)},${n(cy)}A${n(r)},${n(r)} 0 1 0 ${n(cx + r)},${n(cy)}Z`;

export const ringPath = (cx: number, cy: number, r1: number, r2: number) =>
	circlePath(cx, cy, r1) + circlePath(cx, cy, r2);

export const rotate = (deg: number) => `rotate(${n(deg)})`;

/**
 * Prefix every id in a piece of SVG markup, and the references to them, so
 * that a copy can sit in the same HTML document as the original without its
 * clip paths resolving to the other copy.
 */
export const scopeIds = (markup: string, prefix: string) =>
	markup
		.replace(/\bid="([^"]+)"/g, `id="${prefix}$1"`)
		.replace(/url\(#([^)]+)\)/g, `url(#${prefix}$1)`);
