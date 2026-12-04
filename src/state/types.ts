import type { Resolution } from "./sizes";

export type View = "front" | "back";
export type ChartLang = "auto" | "en" | "ja" | "la";
export type ResolvedChartLang = Exclude<ChartLang, "auto">;

export interface AstrolabeState {
	view: View;
	/** Show the plate and the rete apart, side by side (front only). */
	separated: boolean;
	// Location
	preset: string;
	lat: number;
	lon: number;
	// Date, time and rete rotation
	dt: string;
	/** Keep the date and time at the present moment. */
	followNow: boolean;
	/** Local sidereal time in hours. */
	lst: number;
	ruleSun: boolean;
	// Plate
	almStep: number;
	aziStep: number;
	twilight: "none" | "6" | "12" | "18" | "all";
	unequal: boolean;
	/** Lines of the twelve astrological houses below the horizon, and how they are divided. */
	houses: "none" | "regio" | "campanus";
	tropics: boolean;
	plateLabels: boolean;
	// Rete
	magLimit: number;
	/** Names engraved along the star pointers, turning with the rete. */
	starNames: boolean;
	zodiacStyle: "name" | "symbol";
	eclTick: number;
	// Rule
	rule: boolean;
	ruleAngle: number;
	/** Declination scale along the rule. */
	ruleDec: boolean;
	ruleShape: "straight" | "crank";
	/** Pointed at both ends, or at one end only. */
	ruleEnds: "both" | "one";
	// Limb and throne
	hourStyle: "roman" | "arabic" | "0-23" | "24" | "none";
	hourDiv: number;
	degStyle: "360" | "quad" | "none";
	throne: boolean;
	// Back
	altScale: boolean;
	zodiacRing: boolean;
	calendar: boolean;
	/**
	 * Where the calendar ring is centred: on the instrument, with the days
	 * spaced unevenly, or moved towards the Sun's apogee, with the days
	 * spaced evenly.
	 */
	calendarCentre: "concentric" | "eccentric";
	sineQ: boolean;
	hourArcs: boolean;
	shadow: boolean;
	alidadeAngle: number;
	alidadeShape: "straight" | "crank";
	// Astronomical constants (the epoch is the year of the date)
	precess: boolean;
	autoEps: boolean;
	eps: number;
	limitAuto: boolean;
	limitDec: number;
	// Text and output
	chartLang: ChartLang;
	font: "serif" | "sans";
	/** Black and white line art, or the instrument in coloured metal. */
	finish: "mono" | "color";
	/** Line width, for black and white. */
	lw: number;
	drag: "rete" | "rule" | "none";
	/** Size of the saved image: it fits on a screen of this resolution. */
	resolution: Resolution;
}

export type StateKey = keyof AstrolabeState;

/** Position of the Sun derived from the date. */
export interface SunPosition {
	/** Ecliptic longitude. */
	lam: number;
	ra: number;
	dec: number;
}
