import type { AstrolabeState } from "./types";

export const DEFAULT_STATE: AstrolabeState = {
	view: "front",
	separated: false,
	preset: "tokyo",
	lat: 35.68,
	lon: 139.54,
	dt: "",
	followNow: true,
	lst: 0,
	ruleSun: true,
	almStep: 5,
	aziStep: 10,
	twilight: "18",
	unequal: true,
	houses: "none",
	tropics: true,
	plateLabels: true,
	magLimit: 1.6,
	starNames: true,
	zodiacStyle: "name",
	eclTick: 1,
	rule: true,
	ruleAngle: 30,
	ruleDec: true,
	ruleShape: "straight",
	ruleEnds: "both",
	hourStyle: "roman",
	hourDiv: 4,
	degStyle: "360",
	throne: true,
	altScale: true,
	zodiacRing: true,
	calendar: true,
	calendarCentre: "concentric",
	sineQ: true,
	hourArcs: true,
	asr: false,
	shadow: true,
	alidadeAngle: 30,
	alidadeShape: "straight",
	precess: true,
	autoEps: true,
	eps: 23.44,
	limitAuto: true,
	limitDec: -30,
	chartLang: "la",
	font: "serif",
	finish: "mono",
	lw: 1,
	drag: "rete",
	diameter: 180,
};

/** A moment in local time, to the minute, formatted for a datetime-local input. */
export function formatLocal(d: Date): string {
	const p = (x: number) => String(x).padStart(2, "0");
	return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export const freshState = (): AstrolabeState => ({
	...DEFAULT_STATE,
	dt: nowLocal(),
});

/** Current local time formatted for a datetime-local input. */
export const nowLocal = () => formatLocal(new Date());
