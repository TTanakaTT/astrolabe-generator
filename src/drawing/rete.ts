import { eclToEq, precess } from "../astro/astronomy";
import { atan2, clamp, round2 as n, type Point } from "../astro/math";
import { STARS } from "../astro/stars";
import { starName } from "../i18n/chart";
import { chartYear } from "../state/derive";
import { ZODIAC_SYMBOLS } from "./constants";
import type { Geometry } from "./geometry";
import { starLabelsSvg } from "./starLabels";
import { circ, circlePath, line, ringPath, text } from "./svg";

/** A star placed on the rete, used later for label layout. */
export interface ReteStar {
	/** Star position. */
	p: Point;
	/** Unit vector from the star toward the base of its pointer. */
	u: Point;
	label: string;
}

export interface Rete {
	/** Rete artwork, drawn unrotated (sidereal time 0). */
	body: string;
	stars: ReteStar[];
}

/** A flame-shaped star pointer whose tip sits on the star. */
function pointerPath(p: Point, u: Point, L: number, w: number): string {
	const v: Point = [-u[1], u[0]];
	const B: Point = [p[0] + u[0] * L, p[1] + u[1] * L];
	const c1: Point = [
		p[0] + u[0] * L * 0.5 + v[0] * w * 1.25,
		p[1] + u[1] * L * 0.5 + v[1] * w * 1.25,
	];
	const c2: Point = [
		p[0] + u[0] * L * 0.5 - v[0] * w * 1.25,
		p[1] + u[1] * L * 0.5 - v[1] * w * 1.25,
	];
	const b1: Point = [B[0] + v[0] * w, B[1] + v[1] * w];
	const b2: Point = [B[0] - v[0] * w, B[1] - v[1] * w];
	return (
		`M${n(p[0])},${n(p[1])}Q${n(c1[0])},${n(c1[1])} ${n(b1[0])},${n(b1[1])}` +
		`A${n(w)},${n(w)} 0 0 0 ${n(b2[0])},${n(b2[1])}Q${n(c2[0])},${n(c2[1])} ${n(p[0])},${n(p[1])}Z`
	);
}

/** The rete (star map): ecliptic ring, star pointers, bars and the index pointer. */
export function reteSvg(g: Geometry): Rete {
	const { R, s, eps, lim, RP, st, text: T, sun } = g;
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

	if (st.bars) {
		const a = R - ringW / 2;
		shapes.push(`M${-a},${-barW / 2}H${a}V${barW / 2}H${-a}Z`);
		shapes.push(`M${-barW / 2},${-a}H${barW / 2}V${a}H${-barW / 2}Z`);
	}
	shapes.push(circlePath(0, 0, 7.5));
	// Index pointer (almuri) at right ascension 0h, reaching into the limb's scale.
	shapes.push(
		`M-4.5,${-(R - ringW + 1)}L0,${-(g.dims.reach - 1)}L4.5,${-(R - ringW + 1)}Z`,
	);
	deco.push(circ(0, 0, 1.8, "t"));

	// Stars.
	const stars: ReteStar[] = [];
	const year = chartYear(st);
	for (const S of STARS) {
		if (S.mag > st.magLimit) continue;
		const [ra, dec] = st.precess ? precess(S.ra, S.dec, year) : [S.ra, S.dec];
		if (s * dec < lim + 1) continue;
		const p = RP(ra, dec);
		const r = Math.hypot(p[0], p[1]);
		if (r > R - ringW - 1.5 || r < 9) continue;
		const u: Point = r > 30 ? [-p[0] / r, -p[1] / r] : [p[0] / r, p[1] / r];
		const L = clamp(17 - 3 * S.mag, 9, 19);
		const w = clamp(3.3 - 0.55 * S.mag, 1.7, 3.8);
		shapes.push(pointerPath(p, u, L, w));
		deco.push(circ(p[0] + u[0] * L, p[1] + u[1] * L, w * 0.42, "t"));
		deco.push(circ(p[0], p[1], 1.05, "dot"));
		stars.push({ p, u, label: starName(T, S.name) });
	}

	// Star names that turn with the rete; upright names are laid out later in screen space.
	if (st.starNames && !st.starUpright) deco.push(starLabelsSvg(stars, 0, R));

	// Sun.
	if (st.showSun && sun) {
		const p = RP(sun.ra, sun.dec);
		deco.push(circ(p[0], p[1], 3.6, "n fw") + circ(p[0], p[1], 0.9, "dot"));
	}

	let body: string;
	if (st.reteStyle === "cut") {
		// A thick outline under a white fill hides the plate lines below.
		body =
			`<g>${shapes.map((d) => `<path class="re" d="${d}"/>`).join("")}</g>` +
			`<g>${shapes.map((d) => `<path class="rf" d="${d}"/>`).join("")}</g>`;
	} else {
		body = shapes.map((d) => `<path class="rl" d="${d}"/>`).join("");
	}
	return { body: body + deco.join(""), stars };
}
