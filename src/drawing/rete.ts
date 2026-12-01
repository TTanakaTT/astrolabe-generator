import { eclToEq, precess } from "../astro/astronomy";
import { atan2, clamp, round2 as n, type Point } from "../astro/math";
import { STARS } from "../astro/stars";
import { starName } from "../i18n/chart";
import { chartYear } from "../state/derive";
import { ZODIAC_SYMBOLS } from "./constants";
import type { Geometry } from "./geometry";
import { circ, circlePath, line, ringPath, text } from "./svg";

/** The rete, drawn unrotated (sidereal time 0). */
export interface Rete {
	/** The artwork: the cut metal with its engraving. */
	body: string;
	/** The outline of the metal alone, for the shadow it casts. */
	silhouette: string;
}

/** Size of the star names engraved on the pointers. */
const NAME_SIZE = 5.8;

/** Rough text width estimate; CJK glyphs are treated as full width. */
export function textWidth(str: string, size: number): number {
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

const pt = (p: Point) => `${n(p[0])},${n(p[1])}`;

/** The point `a` along `u` and `b` across it (along `v`) from `p`. */
const at = (p: Point, u: Point, v: Point, a: number, b: number): Point => [
	p[0] + u[0] * a + v[0] * b,
	p[1] + u[1] * a + v[1] * b,
];

/**
 * A star pointer whose tip sits on the star: a flame `L` long, `w` wide at
 * its base, swelling into a straight blade `blade` long when it carries a
 * name, rounded off at the end.
 */
export function pointerPath(
	p: Point,
	u: Point,
	L: number,
	w: number,
	blade = 0,
): string {
	const v: Point = [-u[1], u[0]];
	const end = L + blade;
	// A plain flame bellies out beyond its base; a blade runs on straight.
	const belly = blade > 0 ? 1.05 : 1.25;
	const c1 = at(p, u, v, L * 0.5, w * belly);
	const c2 = at(p, u, v, L * 0.5, -w * belly);
	const a1 = at(p, u, v, L, w);
	const b1 = at(p, u, v, end, w);
	const b2 = at(p, u, v, end, -w);
	const a2 = at(p, u, v, L, -w);
	const run = blade > 0 ? `L${pt(b1)}` : "";
	const back = blade > 0 ? `L${pt(a2)}` : "";
	return (
		`M${pt(p)}Q${pt(c1)} ${pt(a1)}${run}` +
		`A${n(w)},${n(w)} 0 0 0 ${pt(b2)}${back}Q${pt(c2)} ${pt(p)}Z`
	);
}

/**
 * Angle that lays text along `u`, turned half round where it would otherwise
 * read upside down on the unturned rete.
 */
export function alongAngle(u: Point): number {
	const a = atan2(u[1], u[0]);
	return a > 90 ? a - 180 : a < -90 ? a + 180 : a;
}

/** The rete (star map): ecliptic ring, star pointers, bars and the index pointer. */
export function reteSvg(g: Geometry): Rete {
	const { R, s, eps, lim, RP, st, text: T } = g;
	const ringW = 7;
	const bandW = 16;
	const barW = 5;
	const tickBand = 6;
	const shapes: string[] = [];
	const deco: string[] = [];

	shapes.push(ringPath(0, 0, R, R - ringW));

	// Ecliptic ring.
	const p1 = RP(...eclToEq(90, eps));
	const p2 = RP(...eclToEq(270, eps));
	const C: Point = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
	const rE = Math.hypot(p1[0] - p2[0], p1[1] - p2[1]) / 2;
	shapes.push(ringPath(C[0], C[1], rE, rE - bandW));
	deco.push(circ(C[0], C[1], rE - tickBand, "t"));

	const inward = (p: Point): Point => {
		const dx = C[0] - p[0];
		const dy = C[1] - p[1];
		const dl = Math.hypot(dx, dy);
		return [dx / dl, dy / dl];
	};
	for (let lam = 0; lam < 360; lam += st.eclTick) {
		const p = RP(...eclToEq(lam, eps));
		const u = inward(p);
		const L =
			lam % 30 === 0
				? bandW
				: lam % 10 === 0
					? tickBand
					: lam % 5 === 0
						? 4.2
						: 2.6;
		deco.push(
			line(
				p[0],
				p[1],
				p[0] + u[0] * L,
				p[1] + u[1] * L,
				lam % 30 === 0 ? "n" : "t",
			),
		);
	}
	const symbol = st.zodiacStyle === "symbol";
	for (let k = 0; k < 12; k++) {
		const p = RP(...eclToEq(15 + 30 * k, eps));
		const u = inward(p);
		const d = tickBand + (bandW - tickBand) / 2;
		const q: Point = [p[0] + u[0] * d, p[1] + u[1] * d];
		const rot = atan2(-u[0], u[1]);
		deco.push(
			text(
				q[0],
				q[1],
				symbol ? ZODIAC_SYMBOLS[k] : T.zodiac[k],
				symbol ? 9 : 7.2,
				{ rot },
			),
		);
	}

	// The cross bars that hold the rings together.
	const a = R - ringW / 2;
	shapes.push(`M${-a},${-barW / 2}H${a}V${barW / 2}H${-a}Z`);
	shapes.push(`M${-barW / 2},${-a}H${barW / 2}V${a}H${-barW / 2}Z`);
	shapes.push(circlePath(0, 0, 7.5));
	// Index pointer (almuri) at right ascension 0h, reaching into the limb's scale.
	shapes.push(
		`M-4.5,${-(R - ringW + 1)}L0,${-(g.dims.reach - 1)}L4.5,${-(R - ringW + 1)}Z`,
	);
	deco.push(circ(0, 0, 1.8, "t"));

	// Stars, each named along its own pointer when names are shown. Names
	// are not kept apart: where the stars crowd, so do their pointers.
	const year = chartYear(st);
	for (const S of STARS) {
		if (S.mag > st.magLimit) continue;
		const [ra, dec] = st.precess ? precess(S.ra, S.dec, year) : [S.ra, S.dec];
		if (s * dec < lim + 1) continue;
		const p = RP(ra, dec);
		const r = Math.hypot(p[0], p[1]);
		if (r > R - ringW - 1.5 || r < 9) continue;
		const u: Point = r > 30 ? [-p[0] / r, -p[1] / r] : [p[0] / r, p[1] / r];
		if (st.starNames) {
			const name = starName(T, S.name);
			const L = clamp(12 - 1.6 * S.mag, 7.5, 13);
			const w = clamp(4.8 - 0.25 * S.mag, 4.2, 5);
			const blade = textWidth(name, NAME_SIZE) + 3;
			shapes.push(pointerPath(p, u, L, w, blade));
			const c = at(p, u, [0, 0], L + blade / 2 + 0.6, 0);
			deco.push(text(c[0], c[1], name, NAME_SIZE, { rot: alongAngle(u) }));
		} else {
			const L = clamp(19 - 3 * S.mag, 11, 21);
			const w = clamp(3.8 - 0.6 * S.mag, 2, 4.3);
			shapes.push(pointerPath(p, u, L, w));
			deco.push(circ(p[0] + u[0] * L, p[1] + u[1] * L, w * 0.42, "t"));
		}
		deco.push(circ(p[0], p[1], 1.05, "dot"));
	}

	// Cut from the sheet: a thick outline under the fill marks the edge and,
	// in black and white, hides the plate lines below.
	const body =
		`<g>${shapes.map((d) => `<path class="re" d="${d}"/>`).join("")}</g>` +
		`<g>${shapes.map((d) => `<path class="rf m-rete" d="${d}"/>`).join("")}</g>`;
	const silhouette = shapes.map((d) => `<path class="sil" d="${d}"/>`).join("");
	return { body: body + deco.join(""), silhouette };
}
