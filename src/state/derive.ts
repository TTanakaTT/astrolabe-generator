import {
	eclToEq,
	gmst,
	jdFromDate,
	obliquity,
	sunLon,
} from "../astro/astronomy";
import { norm180, norm360 } from "../astro/math";
import { formatLocal } from "./defaults";
import type { AstrolabeState, SunPosition } from "./types";

export const hemisphereSign = (st: AstrolabeState): 1 | -1 =>
	st.lat < 0 ? -1 : 1;

/**
 * Year the stars, the obliquity and the calendar are worked out for: the year
 * of the configured date, or the current year when no valid date is set.
 */
export function chartYear(st: AstrolabeState): number {
	const d = new Date(st.dt);
	return st.dt && !Number.isNaN(d.getTime())
		? d.getFullYear()
		: new Date().getFullYear();
}

export const effectiveObliquity = (st: AstrolabeState) =>
	st.autoEps ? obliquity(chartYear(st)) : st.eps;

function julianDate(st: AstrolabeState): number | null {
	if (!st.dt) return null;
	const d = new Date(st.dt);
	return Number.isNaN(d.getTime()) ? null : jdFromDate(d);
}

/** Position of the Sun at the configured date, or null when no valid date is set. */
export function computeSun(st: AstrolabeState): SunPosition | null {
	const jd = julianDate(st);
	if (jd === null) return null;
	const lam = sunLon(jd);
	const [ra, dec] = eclToEq(lam, effectiveObliquity(st));
	return { lam, ra, dec };
}

/** Local sidereal time in hours at the configured date, or null without a valid date. */
export function siderealTime(st: AstrolabeState): number | null {
	const jd = julianDate(st);
	return jd === null ? null : norm360(gmst(jd) + st.lon) / 15;
}

/** The turn, in degrees, that brings the rete from sidereal time `from` to `to` (hours) the short way. */
export const turnBetween = (from: number, to: number) =>
	norm180((to - from) * 15);

/** Sidereal days per solar day: the stars come round about four minutes early. */
const SIDEREAL_RATE = 1.00273790935;

/**
 * Turn the rete by `deg` degrees of sidereal time (positive is later) by
 * moving the clock; whole turns move it by whole sidereal days. The time is
 * kept to the minute while the rete keeps the exact turn, so it can be
 * turned by less than a minute's worth.
 */
export function turnRete(st: AstrolabeState, deg: number): AstrolabeState {
	const lst = norm360(st.lst * 15 + deg) / 15;
	const at = siderealTime(st);
	if (at === null) return { ...st, lst };
	// The rete may already stand a little off the minute shown.
	const shown = norm180((st.lst - at) * 15);
	const ms = ((shown + deg) / 15 / SIDEREAL_RATE) * 3600000;
	const t = new Date(
		Math.round((new Date(st.dt).getTime() + ms) / 60000) * 60000,
	);
	return { ...st, lst, dt: formatLocal(t), followNow: false };
}

/**
 * Fill in values that follow from other settings: the sidereal time from the
 * date and the longitude (unless `syncLst` is false, when the rete has just
 * been turned to a time between minutes), and the rule angle when the rule
 * follows the Sun.
 */
export function withDerived(
	st: AstrolabeState,
	syncLst = true,
): AstrolabeState {
	const sun = computeSun(st);
	let { lst, ruleAngle } = st;
	if (syncLst) lst = siderealTime(st) ?? lst;
	if (st.ruleSun && sun)
		ruleAngle = norm360(hemisphereSign(st) * (lst * 15 - sun.ra));
	return lst === st.lst && ruleAngle === st.ruleAngle
		? st
		: { ...st, lst, ruleAngle };
}

/** Rotation of the rete in screen degrees for the current sidereal time. */
export const reteAngle = (st: AstrolabeState) =>
	hemisphereSign(st) * st.lst * 15;
