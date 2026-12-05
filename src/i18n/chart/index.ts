import type { AstrolabeState, ChartLang } from "../../state/types";
import en from "./en.json";
import ja from "./ja.json";
import la from "./la.json";

/**
 * Text drawn on the astrolabe itself, independent of the interface language.
 * Each part's words are in the language chosen for them (see chartTextFor).
 */
export interface ChartText {
	east: string;
	west: string;
	latNorth: string;
	latSouth: string;
	/** Names of the months, on the calendar ring on the back. */
	months: string[];
	/** Names of the signs of the zodiac. */
	zodiac: string[];
	/** Localized star names keyed by catalog name; missing entries fall back to the catalog name. */
	stars: Record<string, string>;
}

const CHART_TEXT: Record<ChartLang, ChartText> = { en, ja, la };

export const getChartText = (lang: ChartLang): ChartText =>
	CHART_TEXT[lang] ?? CHART_TEXT.la;

/** The text of a language, or Latin when the setting names none. */
const textOf = (v: string): ChartText =>
	CHART_TEXT[v as ChartLang] ?? CHART_TEXT.la;

/**
 * The words on the instrument: `zodiac` holds the signs on the rete, and
 * `ringZodiac` those on the ring on the back.
 */
export interface ChartWords extends ChartText {
	ringZodiac: string[];
}

/**
 * The words on the instrument, each in the language chosen where it is
 * engraved: the plate's words with its labels, the signs on the rete and on
 * the back's ring each with their own setting, the months with the calendar
 * ring, and the stars with their names. Stars named in English keep the
 * catalogue's names.
 */
export function chartTextFor(
	st: Pick<
		AstrolabeState,
		"plateLabels" | "zodiac" | "zodiacRing" | "calendar" | "starNames"
	>,
): ChartWords {
	const plate = textOf(st.plateLabels);
	return {
		east: plate.east,
		west: plate.west,
		latNorth: plate.latNorth,
		latSouth: plate.latSouth,
		months: textOf(st.calendar).months,
		zodiac: textOf(st.zodiac).zodiac,
		ringZodiac: textOf(st.zodiacRing).zodiac,
		stars: st.starNames === "ja" ? CHART_TEXT.ja.stars : {},
	};
}

export const starName = (t: ChartText, name: string) => t.stars[name] ?? name;

/** Format an angle as degrees and arc minutes, e.g. 35°41′. */
export function formatDM(v: number): string {
	const t = Math.round(v * 60);
	return `${Math.floor(t / 60)}°${String(t % 60).padStart(2, "0")}′`;
}

export const latitudeLabel = (t: ChartText, lat: number) =>
	(lat < 0 ? t.latSouth : t.latNorth).replace(
		"{value}",
		formatDM(Math.abs(lat)),
	);
