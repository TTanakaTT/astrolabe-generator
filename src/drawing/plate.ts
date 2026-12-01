import { altAzToHD } from "../astro/astronomy";
import {
	acos,
	round2 as n,
	norm360,
	type Point,
	sin,
	tan,
} from "../astro/math";
import { latitudeLabel } from "../i18n/chart";
import type { Geometry } from "./geometry";
import { circ, line, poly, text } from "./svg";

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
		if (st.plateLabels) {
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

	// Labels.
	if (st.plateLabels) {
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
		`${shade}${circ(0, 0, R, "k")}</g>`;
	return { defs, svg };
}
