import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { currentLanguage } from "../i18n";
import { chartLangChoice, resolveChartLang } from "../state/chartLang";
import type { ChartLang, ResolvedChartLang } from "../state/types";

/**
 * The language of the chart text, and a way to pick it. Picking the interface
 * language makes the chart follow the interface. When the interface switches
 * language, a chart in the old interface language follows it too (for
 * example English picked while the interface was Japanese, then the
 * interface switched to English and back).
 */
export function useChartLang(
	stored: ChartLang,
	store: (value: ChartLang) => void,
): [ResolvedChartLang, (picked: ResolvedChartLang) => void] {
	const { i18n } = useTranslation();
	const uiLang = currentLanguage(i18n.resolvedLanguage);

	const prevUiLang = useRef(uiLang);
	const storeRef = useRef(store);
	storeRef.current = store;
	useEffect(() => {
		const prev = prevUiLang.current;
		prevUiLang.current = uiLang;
		if (prev !== uiLang && stored === prev) storeRef.current("auto");
	}, [uiLang, stored]);

	const pick = (picked: ResolvedChartLang) =>
		store(chartLangChoice(picked, uiLang));
	return [resolveChartLang(stored, uiLang), pick];
}
