import { useMemo } from "react";
import { buildScene, type Scene, type SceneOptions } from "../drawing/scene";
import { getChartText } from "../i18n/chart";
import { chartYear } from "../state/derive";
import type { AstrolabeState, ResolvedChartLang } from "../state/types";

/**
 * Build the scene for the current settings. Sidereal time and the angles of
 * the rule and the alidade only change rotations, and taking the rete off the
 * plate only moves parts, so they are reset before the settings are
 * serialized into the cache key. Of the date only the year shows in the
 * drawing (star positions, obliquity, calendar), so turning the rete, which
 * moves the clock, does not rebuild it either.
 */
export function useScene(
	state: AstrolabeState,
	chartLang: ResolvedChartLang,
	options: SceneOptions,
): Scene {
	const { ring } = options;
	const key = JSON.stringify({
		...state,
		lst: 0,
		ruleAngle: 0,
		alidadeAngle: 0,
		separated: false,
		dt: `${chartYear(state)}-07-01T12:00`,
		followNow: false,
	} satisfies AstrolabeState);
	return useMemo(
		() => buildScene(JSON.parse(key), getChartText(chartLang), { ring }),
		[key, chartLang, ring],
	);
}
