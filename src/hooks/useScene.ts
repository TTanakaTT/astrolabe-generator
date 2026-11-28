import { useMemo } from "react";
import { buildScene, type Scene } from "../drawing/scene";
import { getChartText } from "../i18n/chart";
import type {
	AstrolabeState,
	ResolvedChartLang,
	SunPosition,
} from "../state/types";

interface SceneInput {
	state: AstrolabeState;
	sun: SunPosition | null;
}

/**
 * Build the scene for the current settings. Sidereal time and the rule angle
 * only change rotations and are not used by the drawing, so they are zeroed
 * before the inputs are serialized into the cache key; this keeps dragging
 * cheap.
 */
export function useScene(
	state: AstrolabeState,
	chartLang: ResolvedChartLang,
	sun: SunPosition | null,
): Scene {
	const key = JSON.stringify({
		state: { ...state, lst: 0, ruleAngle: 0 },
		sun,
	} satisfies SceneInput);
	return useMemo(() => {
		const input = JSON.parse(key) as SceneInput;
		return buildScene(input.state, getChartText(chartLang), input.sun);
	}, [key, chartLang]);
}
