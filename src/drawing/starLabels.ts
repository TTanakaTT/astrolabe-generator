import { cos, type Point, sin } from "../astro/math";
import type { ReteStar } from "./rete";
import { text } from "./svg";

type Box = [number, number, number, number];

/** Rough text width estimate; CJK glyphs are treated as full width. */
function textWidth(str: string, size: number): number {
	let w = 0;
	for (const ch of str) {
		const c = ch.codePointAt(0) ?? 0;
		w +=
			c > 0x2e80
				? size
				: /[A-Z]/.test(ch)
					? size * 0.68
					: ch === " "
						? size * 0.3
						: size * 0.52;
	}
	return w;
}

/**
 * Lay out star names around their stars.
 *
 * `rot` is the rete rotation; pass 0 to draw labels inside the rotating rete,
 * or the current angle to keep them upright in screen space. Positions that
 * overlap another label or star, or run past the plate of radius `radius`,
 * are skipped, and names that fit nowhere are dropped.
 */
export function starLabelsSvg(
	stars: readonly ReteStar[],
	rot: number,
	radius: number,
): string {
	const size = 6;
	const h = size * 1.2;
	const gap = 3.5;
	const ca = cos(rot);
	const sa = sin(rot);
	const rotp = (v: Point): Point => [
		v[0] * ca - v[1] * sa,
		v[0] * sa + v[1] * ca,
	];

	const pts = stars.map((o) => rotp(o.p));
	// Star dots are obstacles too.
	const boxes: Box[] = pts.map((q) => [
		q[0] - 1.6,
		q[1] - 1.6,
		q[0] + 1.6,
		q[1] + 1.6,
	]);
	const hit = (b: Box) =>
		boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);

	let out = "";
	stars.forEach((o, i) => {
		const q = pts[i];
		const u = rotp(o.u);
		const w = textWidth(o.label, size);
		const back: Point = [-u[0], -u[1]];
		const side: Point = [-u[1], u[0]];
		const dirs: Point[] = [
			back,
			side,
			[-side[0], -side[1]],
			[1, 0],
			[-1, 0],
			[0, -1],
			[0, 1],
		];
		for (const d of dirs) {
			const c: Point = [q[0] + d[0] * gap, q[1] + d[1] * gap];
			const anchor = d[0] > 0.38 ? "start" : d[0] < -0.38 ? "end" : "middle";
			const cy =
				anchor === "middle" ? c[1] + (d[1] > 0 ? h / 2 : -h / 2) : c[1];
			const x0 =
				anchor === "start" ? c[0] : anchor === "end" ? c[0] - w : c[0] - w / 2;
			const b: Box = [x0, cy - h / 2, x0 + w, cy + h / 2];
			if (
				Math.hypot(
					Math.max(Math.abs(b[0]), Math.abs(b[2])),
					Math.max(Math.abs(b[1]), Math.abs(b[3])),
				) >
				radius + 4
			)
				continue;
			if (hit(b)) continue;
			boxes.push(b);
			out += text(c[0], cy, o.label, size, { anchor, halo: true });
			break;
		}
	});
	return out;
}
