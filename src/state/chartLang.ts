import type { ChartLang, ResolvedChartLang } from "./types";

/**
 * The chart text follows the interface language unless another language is
 * chosen. Following is stored as "auto"; the panel offers only the concrete
 * languages.
 */
export const resolveChartLang = (
	stored: ChartLang,
	ui: ResolvedChartLang,
): ResolvedChartLang => (stored === "auto" ? ui : stored);

/**
 * How a language picked on the panel is stored: picking the interface's own
 * language means following it, so that switching the interface later takes
 * the chart along. Latin, or the other interface language, stays as picked.
 */
export const chartLangChoice = (
	picked: ResolvedChartLang,
	ui: ResolvedChartLang,
): ChartLang => (picked === ui ? "auto" : picked);
