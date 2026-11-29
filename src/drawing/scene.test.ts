import { describe, expect, it } from "vitest";
import { getChartText } from "../i18n/chart";
import { DEFAULT_STATE } from "../state/defaults";
import { computeSun } from "../state/derive";
import type { AstrolabeState, View } from "../state/types";
import { buildScene, partScene, viewParts } from "./scene";

const VIEWS: View[] = ["front", "back"];
const st: AstrolabeState = { ...DEFAULT_STATE, dt: "2026-06-21T12:00" };
const scene = (s: AstrolabeState) =>
	buildScene(s, getChartText("en"), computeSun(s));

describe("buildScene", () => {
	// Northern, southern, equatorial and near-polar plates.
	it.each([35.68, -33.87, 0, 80])(
		"draws every view at latitude %s without invalid numbers",
		(lat) => {
			for (const view of VIEWS) {
				const sc = scene({ ...st, lat, view });
				const svg = [sc.defs, sc.base, sc.rete ?? "", sc.rule ?? ""].join("");
				expect(svg.length).toBeGreaterThan(0);
				expect(svg).not.toMatch(/NaN|Infinity|undefined/);
			}
		},
	);
});

describe("view parts", () => {
	it("saves the back, the assembled front, or the plate and rete apart", () => {
		expect(viewParts({ ...st, view: "back", separated: true })).toEqual([
			"back",
		]);
		expect(viewParts(st)).toEqual(["front"]);
		expect(viewParts({ ...st, separated: true })).toEqual(["plate", "rete"]);
	});

	it("builds the rete on the front even when it is not laid on the plate", () => {
		const s = { ...st, rete: false };
		const sc = scene(s);
		expect(sc.rete).not.toBeNull();
		expect(partScene(sc, "front", s).rete).toBeNull();
		expect(partScene(sc, "rete", s).rete).toBe(sc.rete);
	});

	it("keeps the plate and the rete apart", () => {
		const sc = scene(st);
		const plate = partScene(sc, "plate", st);
		expect(plate.base).toBe(sc.base);
		expect([plate.rete, plate.uprightStars, plate.rule]).toEqual([
			null,
			null,
			null,
		]);
		const rete = partScene(sc, "rete", st);
		expect([rete.base, rete.defs, rete.rule]).toEqual(["", "", null]);
		expect(rete.uprightStars).toBe(sc.uprightStars);
	});
});
