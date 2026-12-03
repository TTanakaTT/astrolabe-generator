import { isLeapYear, jdCal, sunLon, sunMean } from "../astro/astronomy";
import {
	atan2,
	cos,
	round2 as n,
	norm360,
	type Point,
	sin,
} from "../astro/math";
import { chartYear } from "../state/derive";
import type { AstrolabeState } from "../state/types";
import { type ArmShape, armPath } from "./arm";
import { RIM, ROUT, ZODIAC_SYMBOLS } from "./constants";
import type { Geometry } from "./geometry";
import { circ, line, polar, poly, seg, text, textAt, tick } from "./svg";

/** Widths of the rings on the back, from the rim inwards. */
const ALT_W = 16;
const ZODIAC_W = 26;
const CALENDAR_W = 26;

/** Radii of the rings on the back. */
export interface BackRings {
	/** Outer edge of the altitude scale, just inside the rim. */
	alt: number;
	/** Outer edge of the ecliptic longitude ring. */
	zodiac: number;
	/** Outer edge of the calendar ring. */
	calendar: number;
	/** Inner edge of the rings: the radius of the quadrants and the shadow square. */
	inner: number;
}

/**
 * The rings on the back, outermost first. A ring left off takes no room, so
 * the rings inside it and the quadrants in the middle grow to fill it.
 */
export function backRings(
	st: Pick<
		AstrolabeState,
		"altScale" | "zodiacRing" | "calendar" | "calendarCentre"
	>,
): BackRings {
	const alt = ROUT - RIM;
	const zodiac = alt - (st.altScale ? ALT_W : 0);
	const calendar = zodiac - (st.zodiacRing ? ZODIAC_W : 0);
	// An eccentric ring lies wholly within its circle, so it leaves the
	// middle less room by twice its offset.
	const shift =
		st.calendarCentre === "eccentric" ? 2 * calendarOffset(calendar) : 0;
	const inner = calendar - (st.calendar ? CALENDAR_W + shift : 0);
	return { alt, zodiac, calendar, inner };
}

/**
 * Eccentricity of the Sun's circle in the eccentric model (Hipparchus): its
 * centre lies this fraction of its radius from the Earth, towards the
 * apogee. It makes the greatest difference between the Sun's mean and true
 * longitudes about 1.9°.
 */
export const SUN_ECCENTRICITY = 0.0334;

/** How far an eccentric calendar ring within radius `r` is moved off centre. */
export const calendarOffset = (r: number) =>
	SUN_ECCENTRICITY * (r - CALENDAR_W / 2);

/** -1 for the left (or upper) side, +1 for the right (or lower). */
type Side = -1 | 1;

/** A quarter of the middle: `sx` picks left or right, `sy` upper or lower. */
export interface Quarter {
	sx: Side;
	sy: Side;
}

/**
 * Where the drawings in the middle go, so that no quarter is left empty
 * while there is something to fill it. The sine quadrant sits upper left and
 * the unequal-hour curves upper right, with the ʿaṣr lines drawn over the
 * sine quadrant, whose lines they are read along; when only one of them is shown it is
 * mirrored into the other's place as well. The shadow square fills the lower
 * half; without it the upper half is mirrored down, and when only the shadow
 * square is shown it is turned upside down to fill the upper half too.
 */
export function backQuadrants(
	st: Pick<AstrolabeState, "sineQ" | "hourArcs" | "asr" | "shadow">,
): { sine: Quarter[]; arcs: Quarter[]; shadow: Side[] } {
	const sine = st.sineQ || st.asr;
	const upper = sine || st.hourArcs;
	const sineX: Side[] = sine ? (st.hourArcs ? [-1] : [-1, 1]) : [];
	const arcsX: Side[] = st.hourArcs ? (sine ? [1] : [1, -1]) : [];
	const rows: Side[] = st.shadow ? [-1] : [-1, 1];
	const quarters = (xs: Side[]) =>
		rows.flatMap((sy) => xs.map((sx): Quarter => ({ sx, sy })));
	return {
		sine: quarters(sineX),
		arcs: quarters(arcsX),
		shadow: st.shadow ? (upper ? [1] : [1, -1]) : [],
	};
}

/** Sine quadrant in one quarter (drawn upper left in the usual layout). */
function sineQuadrant(rIn: number, { sx, sy }: Quarter): string {
	const N = 12;
	let o = "";
	for (let k = 1; k < N; k++) {
		const c = k % 3 === 0 ? "n" : "t";
		const v = (rIn * k) / N;
		const e = Math.sqrt(rIn * rIn - v * v);
		o +=
			line(sx * v, 0, sx * v, sy * e, c) + line(0, sy * v, sx * e, sy * v, c);
	}
	return o;
}

/** Unequal-hour curves in one quarter (drawn upper right in the usual layout). */
function hourArcs(rIn: number, { sx, sy }: Quarter): string {
	let o = "";
	// Each mirroring bends the arcs the other way.
	const sweep = sx * sy < 0 ? 0 : 1;
	for (let h = 1; h <= 6; h++) {
		const a = 15 * h;
		const D = rIn / sin(a);
		const end = [sx * rIn * cos(a), sy * rIn * sin(a)];
		o += `<path class="${h === 6 ? "n" : "t"}" d="M0,0A${n(D / 2)},${n(D / 2)} 0 0 ${sweep} ${n(end[0])},${n(end[1])}"/>`;
		const la = a - (h === 6 ? 3 : 4);
		o += text(sx * (rIn - 7) * cos(la), sy * (rIn - 7) * sin(la), h, 5.6, {
			halo: true,
		});
	}
	return o;
}

/**
 * The altitude of the Sun when the afternoon prayer (ʿaṣr) begins or ends,
 * for its altitude at noon `noon`: when a gnomon's shadow has grown by
 * `gnomons` times the gnomon's length beyond its length at noon. The prayer
 * begins at one length and, in the Ḥanafī reckoning, at two.
 */
export function asrAltitude(noon: number, gnomons: number): number {
	return atan2(1, gnomons + cos(noon) / sin(noon));
}

/**
 * The ʿaṣr lines in one quarter, read with the sine quadrant's lines: set
 * the alidade at the Sun's altitude at noon; where it crosses a line, follow
 * the parallel to the rim, which gives the Sun's altitude at the start (1)
 * or end (2) of the prayer. Each runs from the end of the horizontal radius,
 * for a Sun low at noon, to the vertical radius, for a Sun overhead.
 */
function asrLines(rIn: number, { sx, sy }: Quarter, name: string): string {
	let o = "";
	for (const g of [1, 2]) {
		const at = (noon: number): Point => {
			const h = rIn * sin(asrAltitude(noon, g));
			return [(sx * h * cos(noon)) / sin(noon), sy * h];
		};
		const pts: Point[] = [[sx * rIn, 0]];
		for (let noon = 1; noon <= 90; noon += 1) pts.push(at(noon));
		o += poly(pts, g === 1 ? "n" : "n dash");
		const q = at(62);
		o += text(q[0], q[1] - sy * 3.2, `${name} ${g}`, 4.6, { halo: true });
	}
	return o;
}

/** Direction of an ecliptic longitude on the back: the vernal equinox on the left, increasing clockwise. */
export const thB = (lam: number) => norm360(270 + lam);

/** Lengths of the months of year `y`. */
const monthLengths = (y: number) => [
	31,
	isLeapYear(y) ? 29 : 28,
	31,
	30,
	31,
	30,
	31,
	31,
	30,
	31,
	30,
	31,
];

/**
 * The calendar ring, within radius `r0`, marking each day of the year
 * against the Sun's longitude on the ring outside it. Concentric, the days
 * are spaced unevenly, at the Sun's true longitude. Eccentric, as on many
 * European astrolabes, the days are spaced evenly round a ring whose centre
 * is moved towards the Sun's apogee: a line from the instrument's centre
 * through a day then meets the Sun's true longitude.
 */
function calendarRing(
	st: AstrolabeState,
	r0: number,
	months: readonly string[],
): string {
	const y = chartYear(st);
	const eccentric = st.calendarCentre === "eccentric";
	const c = eccentric ? calendarOffset(r0) : 0;
	const { apogee } = sunMean(jdCal(y, 7, 1));
	const E = polar(c, thB(apogee));
	const rOut = r0 - c;
	const rMid = rOut - 11;
	const rIn = rOut - CALENDAR_W;
	// Direction of a day round the ring's own centre.
	const dir = (jd: number) => thB(eccentric ? sunMean(jd).lon : sunLon(jd));
	const at = (r: number, th: number): Point => {
		const p = polar(r, th);
		return [E[0] + p[0], E[1] + p[1]];
	};
	const mark = (r1: number, r2: number, th: number, cls: string) =>
		seg(at(r1, th), at(r2, th), cls);
	const label = (r: number, th: number, str: string | number, size: number) => {
		const p = at(r, th);
		return text(p[0], p[1], str, size, { rot: th });
	};

	let o = circ(E[0], E[1], rMid, "t") + circ(E[0], E[1], rIn, "n");
	if (eccentric) o += circ(E[0], E[1], rOut, "n");
	const ml = monthLengths(y);
	for (let m = 1; m <= 12; m++) {
		for (let dd = 1; dd <= ml[m - 1]; dd++) {
			const th = dir(jdCal(y, m, dd));
			if (dd === 1) {
				o += mark(rIn, rOut, th, "n");
				continue;
			}
			const L = dd % 10 === 0 ? 5.2 : dd % 5 === 0 ? 4 : 2.5;
			o += mark(rOut - L, rOut, th, dd % 5 === 0 ? "n" : "t");
			if (dd % 10 === 0 && dd < 30) o += label(rOut - 8.2, th, dd, 4.8);
		}
		o += label((rMid + rIn) / 2, dir(jdCal(y, m, 16)), months[m - 1], 7.6);
	}
	return o;
}

/** Shadow square in the lower half (`sy` = 1) or, upside down, the upper (`sy` = -1). */
function shadowSquare(rIn: number, sy: Side): string {
	const sq = rIn * 0.66;
	const b = 7;
	const si = sq - b;
	let o = `<path class="n" d="M${n(-sq)},0V${n(sy * sq)}H${n(sq)}V0"/>`;
	o += `<path class="t" d="M${n(-si)},0V${n(sy * si)}H${n(si)}V0"/>${line(0, 0, 0, sy * sq, "n")}`;
	for (let k = 1; k <= 12; k++) {
		const c = k % 3 === 0 ? "n" : "t";
		const f = k / 12;
		for (const sx of [-1, 1]) {
			// vertical side (umbra versa)
			o += line(sx * si, sy * si * f, sx * sq, sy * sq * f, c);
			// bottom side (umbra recta)
			if (k < 12) o += line(sx * si * f, sy * si, sx * sq * f, sy * sq, c);
			if (k % 3 === 0) {
				o += text(sx * (sq + 3), sy * sq * f, k, 5.6, {
					anchor: sx < 0 ? "end" : "start",
				});
				if (k < 12) o += text(sx * sq * f, sy * (sq + 5.5), k, 5.6);
			}
		}
	}
	o +=
		text(-si + 6, (sy * si) / 2, "UMBRA VERSA", 5.6, { rot: -90 }) +
		text(si - 6, (sy * si) / 2, "UMBRA VERSA", 5.6, { rot: 90 });
	o +=
		text(-si / 2, sy * (si - 6), "UMBRA RECTA", 5.6) +
		text(si / 2, sy * (si - 6), "UMBRA RECTA", 5.6);
	return o;
}

/** The back of the instrument: scales, calendar, sine quadrant and shadow square. */
export function backSvg(g: Geometry): string {
	const { st, text: T } = g;
	const rings = backRings(st);
	const rA0 = rings.alt;
	const rA1 = rA0 - ALT_W;
	const rB0 = rings.zodiac;
	const rB1 = rB0 - 11;
	const rB2 = rB0 - ZODIAC_W;
	const rC0 = rings.calendar;
	const rIn = rings.inner;

	let o = circ(0, 0, ROUT, "k m-mater");
	o += circ(0, 0, rA0, "n");

	if (st.altScale) {
		o += circ(0, 0, rA1, "n");
		for (let d = 0; d < 360; d++) {
			const L = d % 10 === 0 ? 7 : d % 5 === 0 ? 5 : 2.8;
			o += tick(rA0 - L, rA0, d, d % 5 === 0 ? "n" : "t");
			if (d % 10 === 0) o += textAt(rA1 + 4.4, d, Math.abs(90 - (d % 180)), 6);
		}
	}

	if (st.zodiacRing) {
		o += circ(0, 0, rB1, "t") + circ(0, 0, rB2, "n");
		for (let lam = 0; lam < 360; lam++) {
			const th = thB(lam);
			if (lam % 30 === 0) {
				o += tick(rB2, rB0, th, "n");
				continue;
			}
			const L = lam % 10 === 0 ? 8 : lam % 5 === 0 ? 5.5 : 3;
			o += tick(rB0 - L, rB0, th, lam % 5 === 0 ? "n" : "t");
		}
		const symbol = st.zodiacStyle === "symbol";
		for (let k = 0; k < 12; k++) {
			o += textAt(
				(rB1 + rB2) / 2,
				thB(15 + 30 * k),
				symbol ? ZODIAC_SYMBOLS[k] : T.zodiac[k],
				symbol ? 10 : 7.6,
			);
		}
	}

	if (st.calendar) o += calendarRing(st, rC0, T.months);
	// An eccentric ring leaves a crescent inside it: the middle is bounded by
	// its own circle.
	if (st.calendar && st.calendarCentre === "eccentric")
		o += circ(0, 0, rIn, "n");

	o += line(-rIn, 0, rIn, 0, "n") + line(0, -rIn, 0, rIn, "n");

	const q = backQuadrants(st);
	for (const at of q.sine) {
		if (st.sineQ) o += sineQuadrant(rIn, at);
		if (st.asr) o += asrLines(rIn, at, T.asr);
	}
	for (const at of q.arcs) o += hourArcs(rIn, at);
	for (const sy of q.shadow) o += shadowSquare(rIn, sy);

	o += circ(0, 0, 2.2, "n");
	return `<g id="back">${o}</g>`;
}

/** A turning arm: its artwork, and the outline of its metal for the shadow it casts. */
export interface ArmArt {
	art: string;
	silhouette: string;
}

/**
 * The alidade (sighting rule) on the back, straight or cranked, with a sight
 * vane on each arm, drawn upright (pointing at the zenith). Turned by
 * `alidadeRotation`.
 */
export function alidadeSvg(shape: ArmShape): ArmArt {
	const L = ROUT - RIM - 1;
	const sy = L * 0.6;
	const d = armPath({
		length: L,
		width: shape === "crank" ? 10 : 6,
		taper: 18,
		shape,
		ends: "both",
		crankHub: 11,
	});
	const vane = (y: number) => `x="-10" y="${n(y - 3)}" width="20" height="6"`;
	let o = `<path class="rb m-alidade" d="${d}"/>${line(0, -L, 0, L, "t")}`;
	let sil = `<path class="sil" d="${d}"/>`;
	for (const y of [-sy, sy]) {
		o += `<rect class="n m-alidade" ${vane(y)}/>${circ(0, y, 1.3, "t")}`;
		sil += `<rect class="sil" ${vane(y)}/>`;
	}
	o += circ(0, 0, 6.5, "n m-alidade") + circ(0, 0, 1.6, "t");
	sil += circ(0, 0, 6.5, "sil");
	return { art: o, silhouette: sil };
}

/** Rotation of the upright alidade for a sighted altitude. */
export const alidadeRotation = (alt: number) => 90 - alt;

/**
 * The altitude sighted after turning the alidade by `delta` degrees
 * clockwise. The alidade reads the same from either end, so the altitude
 * stays between −90° and 90° however far it is turned.
 */
export function turnAlidade(alt: number, delta: number): number {
	const a = alt - delta;
	return a - 180 * Math.floor((a + 90) / 180);
}
