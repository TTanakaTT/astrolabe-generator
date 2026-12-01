import type { ResolvedChartLang } from "../../state/types";
import en from "./en.json";
import ja from "./ja.json";
import la from "./la.json";

/** Text drawn on the astrolabe itself (independent of the interface language). */
export interface ChartText {
	east: string;
	west: string;
	latNorth: string;
	latSouth: string;
	/** Name of the afternoon prayer, on its curves on the back. */
	asr: string;
	months: string[];
	zodiac: string[];
	/** Localized star names keyed by catalog name; missing entries fall back to the catalog name. */
	stars: Record<string, string>;
}

const CHART_TEXT: Record<ResolvedChartLang, ChartText> = { en, ja, la };

export const getChartText = (lang: ResolvedChartLang): ChartText =>
	CHART_TEXT[lang] ?? CHART_TEXT.en;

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
