import { describe, expect, it } from "vitest";
import { getChartText } from "../i18n/chart";
import { DEFAULT_STATE } from "../state/defaults";
import { computeSun } from "../state/derive";
import type { AstrolabeState, View } from "../state/types";
import { buildScene, exportSizeMm, partScene, viewParts } from "./scene";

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
				const svg = [sc.defs, sc.base, sc.rete ?? "", sc.arm ?? ""].join("");
				expect(svg.length).toBeGreaterThan(0);
				expect(svg).not.toMatch(/NaN|Infinity|undefined/);
			}
		},
	);
});

describe("rule", () => {
	it("carries a declination scale from the plate's edge towards the pole", () => {
		const rule = scene(st).arm ?? "";
		const labels = [...rule.matchAll(/>([^<]+)<\/text>/g)].map((m) => m[1]);
		expect(labels).toEqual([
			"−20",
			"−10",
			"0",
			"10",
			"20",
			"30",
			"40",
			"50",
			"60",
			"70",
		]);
		expect(scene({ ...st, ruleDec: false }).arm).not.toContain("<text");
	});

	it("is drawn in every shape, with or without the scale", () => {
		const rules = new Set<string>();
		for (const ruleShape of ["straight", "crank"] as const)
			for (const ruleEnds of ["both", "one"] as const)
				for (const ruleDec of [true, false]) {
					const rule = scene({ ...st, ruleShape, ruleEnds, ruleDec }).arm;
					expect(rule).not.toMatch(/NaN|undefined/);
					rules.add(rule ?? "");
				}
		expect(rules.size).toBe(8);
	});

	it("draws a cranked alidade on the back", () => {
		const back = (alidadeShape: AstrolabeState["alidadeShape"]) =>
			scene({ ...st, view: "back", alidadeShape });
		expect(back("crank").arm).not.toBe(back("straight").arm);
		expect(back("crank").armId).toBe("alidade");
	});

	it("numbers the scale for the southern sky on a southern plate", () => {
		const rule = scene({ ...st, lat: -33.87 }).arm ?? "";
		expect(rule).toContain(">20</text>");
		expect(rule).toContain(">−70</text>");
	});
});

describe("view parts", () => {
	it("saves the back, the assembled front, or the plate and rete apart", () => {
		expect(viewParts({ ...st, view: "back", separated: true })).toEqual([
			"back",
		]);
		expect(viewParts(st)).toEqual(["front"]);
		expect(viewParts({ ...st, separated: true })).toEqual(["plate", "rete"]);
	});

	it("lays the rete on the assembled front", () => {
		const sc = scene(st);
		expect(partScene(sc, "front")).toBe(sc);
	});

	it("keeps the plate and the rete apart", () => {
		const sc = scene(st);
		const plate = partScene(sc, "plate");
		expect(plate.base).toBe(sc.base);
		expect([plate.rete, plate.uprightStars, plate.arm]).toEqual([
			null,
			null,
			null,
		]);
		const rete = partScene(sc, "rete");
		expect([rete.base, rete.defs, rete.arm]).toEqual(["", "", null]);
		expect(rete.uprightStars).toBe(sc.uprightStars);
	});
});

describe("frame", () => {
	it("leaves out the room for the throne when it is not shown", () => {
		const withThrone = exportSizeMm(st);
		const without = exportSizeMm({ ...st, throne: false });
		expect(without.w).toBe(withThrone.w);
		expect(without.h).toBeLessThan(withThrone.h);
		expect(without.h).toBeCloseTo(without.w);
	});
});
