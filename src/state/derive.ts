import {
	eclToEq,
	gmst,
	jdFromDate,
	obliquity,
	sunLon,
} from "../astro/astronomy";
import { norm360 } from "../astro/math";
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

/**
 * Fill in values that follow from other settings: the sidereal time when it is
 * linked to the date, and the rule angle when the rule follows the Sun.
 */
export function withDerived(st: AstrolabeState): AstrolabeState {
	const jd = julianDate(st);
	const sun = computeSun(st);
	let { lst, ruleAngle } = st;
	if (st.linkTime && jd !== null) lst = norm360(gmst(jd) + st.lon) / 15;
	if (st.ruleSun && sun)
		ruleAngle = norm360(hemisphereSign(st) * (lst * 15 - sun.ra));
	return lst === st.lst && ruleAngle === st.ruleAngle
		? st
		: { ...st, lst, ruleAngle };
}

/** Rotation of the rete in screen degrees for the current sidereal time. */
export const reteAngle = (st: AstrolabeState) =>
	hemisphereSign(st) * st.lst * 15;
