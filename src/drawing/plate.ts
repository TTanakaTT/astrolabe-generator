import { altAzToHD } from "../astro/astronomy";
import {
	acos,
	DEG,
	round2 as n,
	norm360,
	type Point,
	sin,
	tan,
} from "../astro/math";
import { latitudeLabel } from "../i18n/chart";
import { ROMAN_HOURS } from "./constants";
import type { Geometry } from "./geometry";
import { circ, circlePath, line, poly, text } from "./svg";

/** An almucantar (circle of equal altitude) as projected on the plate. */
type Almucantar =
	| { line: true; y: number; yN: number; yS: number }
	| { line?: false; cy: number; r: number; yN: number; yS: number };

const TWILIGHT: Record<string, number[]> = {
	none: [],
	"6": [-6],
	"12": [-12],
	"18": [-18],
	all: [-6, -12, -18],
};

/** A circle on the plate, or a straight line through `p` along `d`. */
export type Track =
	| { line: false; c: Point; r: number }
	| { line: true; p: Point; d: Point };

/** The circle (or line) through three points on the plate. */
export function trackThrough(a: Point, b: Point, c: Point): Track {
	const d =
		2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
	const scale = Math.max(...[a, b, c].map((q) => Math.hypot(q[0], q[1])), 1);
	if (Math.abs(d) < 1e-9 * scale * scale) {
		const [p, q] =
			Math.hypot(b[0] - a[0], b[1] - a[1]) > 1e-9 ? [a, b] : [a, c];
		const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
		return { line: true, p, d: [(q[0] - p[0]) / l, (q[1] - p[1]) / l] };
	}
	const sq = (q: Point) => q[0] * q[0] + q[1] * q[1];
	const ux =
		(sq(a) * (b[1] - c[1]) + sq(b) * (c[1] - a[1]) + sq(c) * (a[1] - b[1])) / d;
	const uy =
		(sq(a) * (c[0] - b[0]) + sq(b) * (a[0] - c[0]) + sq(c) * (b[0] - a[0])) / d;
	return { line: false, c: [ux, uy], r: Math.hypot(a[0] - ux, a[1] - uy) };
}

/**
 * Where the boundaries of the astrological houses below the horizon pass
 * through a point of the sky, for house cusp `k` (1 is the eastern horizon,
 * 4 the lower meridian, 7 the western horizon); fractions give the middle
 * of a house. Every boundary is a great circle through the north and south
 * points of the horizon. Regiomontanus divides the celestial equator into
 * twelve from the east point; Campanus divides the prime vertical.
 */
export function houseCuspPoint(
	system: "regio" | "campanus",
	k: number,
	phi: number,
): [number, number] {
	return system === "regio"
		? [-90 - 30 * (k - 1), 0]
		: altAzToHD(-30 * (k - 1), 90, phi);
}

/**
 * The boundary of the astrological houses at cusp `k` (see houseCuspPoint)
 * as drawn on the plate: the great circle through the north and south points
 * of the horizon and the cusp's point, projected.
 */
export function houseTrack(
	g: Pick<Geometry, "phi" | "P">,
	system: "regio" | "campanus",
	k: number,
): Track {
	const north = altAzToHD(0, 0, g.phi);
	const south = altAzToHD(0, 180, g.phi);
	const x = houseCuspPoint(system, k, g.phi);
	const xb: [number, number] = [x[0] + 180, -x[1]];
	// Three of the circle's points that project well inside the plane: those
	// furthest from the pole the plate is projected from.
	const pts = [north, south, x, xb]
		.sort((u, v) => v[1] - u[1])
		.slice(0, 3)
		.map(([H, de]) => g.P(H, de));
	return trackThrough(pts[0], pts[1], pts[2]);
}

/** The plate (tympan): almucantars, azimuths, twilight and unequal-hour lines. */
export function plateSvg(g: Geometry): { defs: string; svg: string } {
	const { R, s, phi, eps, Req, rad, P, st, text: T } = g;

	// Almucantar of altitude h: the circle whose diameter spans its two meridian crossings.
	const alm = (h: number): Almucantar => {
		const t1 = tan((180 - phi - h) / 2);
		const t2 = tan((h - phi) / 2);
		if (Math.abs(t1) > 1e3)
			return { line: true, y: -Req * t2, yN: -Req * t2, yS: Infinity };
		return {
			cy: (-Req * (t1 + t2)) / 2,
			r: (Req * Math.abs(t1 - t2)) / 2,
			yN: -Req * t2,
			yS: -Req * t1,
		};
	};
	const drawAlm = (a: Almucantar, c: string) =>
		a.line ? line(-R, a.y, R, a.y, c) : circ(0, a.cy, a.r, c);

	const hz = alm(0);
	let defs = `<clipPath id="cpPlate"><circle r="${R}"/></clipPath>`;
	defs += hz.line
		? `<clipPath id="cpHor"><rect x="${-R}" y="${-R}" width="${2 * R}" height="${n(hz.y + R)}"/></clipPath>`
		: `<clipPath id="cpHor"><circle cy="${n(hz.cy)}" r="${n(hz.r)}"/></clipPath>`;

	// Below the horizon: on the plate, outside the horizon's circle.
	defs += hz.line
		? `<clipPath id="cpBelow"><rect x="${-R}" y="${n(hz.y)}" width="${2 * R}" height="${n(R - hz.y)}"/></clipPath>`
		: `<clipPath id="cpBelow"><path clip-rule="evenodd" d="${circlePath(0, 0, R)}${circlePath(0, hz.cy, hz.r)}"/></clipPath>`;
	const below = (q: Point) =>
		hz.line ? q[1] > hz.y : Math.hypot(q[0], q[1] - hz.cy) > hz.r;

	let o = "";
	if (st.tropics)
		o +=
			circ(0, 0, rad(eps), "n") +
			circ(0, 0, rad(0), "n") +
			circ(0, 0, rad(-eps), "n");
	o += line(0, -R, 0, R, "n") + line(-R, 0, R, 0, "t");

	// Azimuth lines (above the horizon only).
	if (st.aziStep > 0) {
		const pz = 90 - phi;
		const yz = Req * tan(pz / 2);
		const yn = -Req / tan(pz / 2);
		const ym = (yz + yn) / 2;
		const d = (yz - yn) / 2;
		let a = "";
		for (let A = st.aziStep; A < 180 - 1e-6; A += st.aziStep)
			a += circ(d / tan(A), -ym, d / sin(A), "t");
		o += `<g clip-path="url(#cpHor)">${a}</g>`;
	}

	// Almucantars.
	const step = st.almStep;
	const major = step >= 10 ? step : step * Math.ceil(10 / step);
	for (let h = step; h < 90 - 1e-6; h += step)
		o += drawAlm(alm(h), Math.abs(h % major) < 1e-6 ? "n" : "t");
	o += drawAlm(hz, "k");

	// Twilight lines.
	for (const h of TWILIGHT[st.twilight] ?? []) o += drawAlm(alm(h), "n dash");

	// Unequal hours: the night arc of each declination divided into twelve.
	let lab = "";
	if (st.unequal) {
		const N = 90;
		const tp = tan(phi);
		for (let k = 1; k <= 11; k++) {
			let cur: Point[] = [];
			for (let i = 0; i <= N; i++) {
				const de = -eps + (2 * eps * i) / N;
				const x = -tp * tan(de);
				if (Math.abs(x) > 1) {
					o += poly(cur);
					cur = [];
					continue;
				}
				const H0 = acos(x);
				cur.push(P(H0 + (k * (180 - H0)) / 6, de));
			}
			o += poly(cur);
		}
		if (st.plateLabels !== "none") {
			const de = -eps * 0.86;
			const x = -tp * tan(de);
			if (Math.abs(x) <= 1) {
				const H0 = acos(x);
				for (let k = 1; k <= 12; k++) {
					const p = P(H0 + ((k - 0.5) * (180 - H0)) / 6, de);
					lab += text(p[0], p[1], k, 6, { halo: true });
				}
			}
		}
	}

	// Astrological houses: the great circles through the north and south
	// points of the horizon, drawn below the horizon, numbered I to VI.
	if (st.houses !== "none") {
		const system = st.houses;
		const track = (k: number) => houseTrack(g, system, k);
		let h = "";
		for (const k of [2, 3, 5, 6]) {
			const t = track(k);
			h += t.line
				? line(
						t.p[0] - t.d[0] * 3 * R,
						t.p[1] - t.d[1] * 3 * R,
						t.p[0] + t.d[0] * 3 * R,
						t.p[1] + t.d[1] * 3 * R,
						"n",
					)
				: circ(t.c[0], t.c[1], t.r, "n");
		}
		o += `<g clip-path="url(#cpBelow)">${h}</g>`;
		if (st.plateLabels !== "none") {
			// Each number on the middle of its house, as near the rim as it fits.
			for (let i = 1; i <= 6; i++) {
				const t = track(i + 0.5);
				let best: Point | null = null;
				for (let a = 0; a < 360; a += 0.5) {
					const q: Point = t.line
						? [
								t.p[0] + t.d[0] * (a - 180) * (R / 90),
								t.p[1] + t.d[1] * (a - 180) * (R / 90),
							]
						: [
								t.c[0] + t.r * Math.cos(a * DEG),
								t.c[1] + t.r * Math.sin(a * DEG),
							];
					const rq = Math.hypot(q[0], q[1]);
					if (rq > R - 8 || !below(q)) continue;
					if (!best || rq > Math.hypot(best[0], best[1])) best = q;
				}
				if (best)
					lab += text(best[0], best[1], ROMAN_HOURS[i], 6, { halo: true });
			}
		}
	}

	// Labels.
	if (st.plateLabels !== "none") {
		for (let h = major; h < 90 - 1e-6; h += major) {
			const a = alm(h);
			if (Math.abs(a.yN) < R - 6)
				lab += text(3.2, a.yN - 3.2, h, 5.6, { anchor: "start", halo: true });
			if (Number.isFinite(a.yS) && Math.abs(a.yS) < R - 6)
				lab += text(3.2, a.yS + 3.6, h, 5.6, { anchor: "start", halo: true });
		}
		if (st.aziStep > 0) {
			const ls = Math.max(st.aziStep, 30);
			for (let az = 0; az < 360; az += ls) {
				const [H, de] = altAzToHD(3.5, az, phi);
				const p = P(H, de);
				if (Math.hypot(p[0], p[1]) < R - 9) {
					const real = s > 0 ? az : norm360(180 - az);
					lab += text(p[0], p[1], real, 5.2, { halo: true });
				}
			}
		}
		lab +=
			text(-s * Req, 6.5, T.east, 7, { halo: true }) +
			text(s * Req, 6.5, T.west, 7, { halo: true });
		lab += text(0, (rad(eps) + rad(0)) / 2, latitudeLabel(T, st.lat), 8, {
			halo: true,
		});
	}

	// Sunk in the mater, the plate is shaded by its rim.
	const shade =
		st.finish === "color"
			? `<circle r="${R}" fill="url(#plateShade)" class="shade"/>`
			: "";
	const svg =
		`<g id="plate">${circ(0, 0, R, "m-plate")}<g clip-path="url(#cpPlate)">${o}${lab}</g>` +
		`${shade}${circ(0, 0, R, "k edge")}</g>`;
	return { defs, svg };
}
