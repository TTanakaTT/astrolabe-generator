import { clamp, cos, type Point, sin, tan } from "../astro/math";
import type { ChartText } from "../i18n/chart";
import { effectiveObliquity } from "../state/derive";
import type { AstrolabeState, SunPosition } from "../state/types";
import { type FrontDims, frontDims } from "./dims";

/**
 * Projection setup shared by all drawing functions.
 *
 * Northern hemisphere: stereographic projection from the south celestial pole
 * onto the equatorial plane. For the southern hemisphere the sphere is flipped,
 * which mirrors the drawing horizontally.
 */
export interface Geometry {
	st: AstrolabeState;
	/** Radii on the front: the plate and the scales on the limb. */
	dims: FrontDims;
	/** Radius of the plate. */
	R: number;
	/** +1 for the northern hemisphere, -1 for the southern. */
	s: 1 | -1;
	/** Absolute latitude. */
	phi: number;
	/** Obliquity of the ecliptic. */
	eps: number;
	/** Declination of the plate's outer circle. */
	lim: number;
	/** Radius of the equator. */
	Req: number;
	/** Radius of a declination circle. */
	rad: (de: number) => number;
	/** Hour angle (west positive) and effective declination to plate coordinates. */
	P: (H: number, de: number) => Point;
	/** Right ascension and declination to rete coordinates (at sidereal time 0). */
	RP: (ra: number, dec: number) => Point;
	text: ChartText;
	sun: SunPosition | null;
}

export function createGeometry(
	st: AstrolabeState,
	text: ChartText,
	sun: SunPosition | null,
): Geometry {
	const dims = frontDims(st);
	const { R } = dims;
	const s = st.lat < 0 ? -1 : 1;
	const phi = clamp(Math.abs(st.lat), 0, 89.5);
	const eps = effectiveObliquity(st);
	const lim = st.limitAuto ? -eps : clamp(st.limitDec, -70, -5);
	const Req = R / tan((90 - lim) / 2);
	const rad = (de: number) => Req * tan((90 - de) / 2);
	const P = (H: number, de: number): Point => {
		const r = rad(de);
		return [s * r * sin(H), -r * cos(H)];
	};
	const RP = (ra: number, dec: number) => P(-ra, s * dec);
	return { st, dims, R, s, phi, eps, lim, Req, rad, P, RP, text, sun };
}
