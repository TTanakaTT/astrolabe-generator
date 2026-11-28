import { describe, expect, it } from "vitest";
import { getChartText } from "../i18n/chart";
import { DEFAULT_STATE } from "../state/defaults";
import { computeSun } from "../state/derive";
import type { AstrolabeState, View } from "../state/types";
import { buildScene } from "./scene";

const VIEWS: View[] = ["front", "plate", "rete", "back"];

describe("buildScene", () => {
	// Northern, southern, equatorial and near-polar plates.
	it.each([35.68, -33.87, 0, 80])(
		"draws every view at latitude %s without invalid numbers",
		(lat) => {
			for (const view of VIEWS) {
				const st: AstrolabeState = {
					...DEFAULT_STATE,
					dt: "2026-06-21T12:00",
					lat,
					view,
				};
				const scene = buildScene(st, getChartText("en"), computeSun(st));
				const svg = [
					scene.defs,
					scene.base,
					scene.rete ?? "",
					scene.rule ?? "",
				].join("");
				expect(svg.length).toBeGreaterThan(0);
				expect(svg).not.toMatch(/NaN|Infinity|undefined/);
			}
		},
	);
});
