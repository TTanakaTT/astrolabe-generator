import { describe, expect, it } from "vitest";
import { getChartText } from "../i18n/chart";
import { DEFAULT_STATE } from "../state/defaults";
import type { AstrolabeState } from "../state/types";
import { createGeometry } from "./geometry";
import { houseTrack, plateSvg, trackThrough } from "./plate";

const st: AstrolabeState = { ...DEFAULT_STATE, dt: "2026-06-21T12:00" };
const geometry = (s: AstrolabeState) => createGeometry(s, getChartText("en"));

describe("trackThrough", () => {
	it("finds the circle through three points", () => {
		const t = trackThrough([1, 0], [0, 1], [-1, 0]);
		expect(t.line).toBe(false);
		if (!t.line) {
			expect(t.c[0]).toBeCloseTo(0);
			expect(t.c[1]).toBeCloseTo(0);
			expect(t.r).toBeCloseTo(1);
		}
	});

	it("gives a line for three points in a row", () => {
		expect(trackThrough([0, 0], [1, 1], [2, 2]).line).toBe(true);
	});
});

describe("astrological houses", () => {
	it.each([35.68, 51.5, -33.87])(
		"bounds the houses by the horizon and the meridian at latitude %s",
		(lat) => {
			const g = geometry({ ...st, lat });
			for (const system of ["regio", "campanus"] as const) {
				// Cusp I is the horizon: the circle of altitude 0.
				const horizon = houseTrack(g, system, 1);
				const east = g.P(-90, 0);
				const west = g.P(90, 0);
				expect(horizon.line).toBe(false);
				if (!horizon.line) {
					for (const q of [east, west])
						expect(
							Math.hypot(q[0] - horizon.c[0], q[1] - horizon.c[1]),
						).toBeCloseTo(horizon.r, 6);
				}
				// Cusp IV is the meridian, a straight line through the centre.
				const meridian = houseTrack(g, system, 4);
				expect(meridian.line).toBe(true);
				if (meridian.line) expect(meridian.d[0]).toBeCloseTo(0, 6);
			}
		},
	);

	it("divides the equator into equal parts for Regiomontanus", () => {
		const g = geometry(st);
		const t = houseTrack(g, "regio", 2);
		const q = g.P(-120, 0);
		expect(t.line).toBe(false);
		if (!t.line)
			expect(Math.hypot(q[0] - t.c[0], q[1] - t.c[1])).toBeCloseTo(t.r, 6);
	});

	it("draws the lines below the horizon, numbered I to VI", () => {
		const plate = (s: AstrolabeState) => plateSvg(geometry(s)).svg;
		expect(plate(st)).not.toContain("cpBelow)");
		for (const houses of ["regio", "campanus"] as const) {
			const svg = plate({ ...st, houses });
			expect(svg).toContain('clip-path="url(#cpBelow)"');
			for (const n of ["I", "II", "III", "IV", "V", "VI"])
				expect(svg).toContain(`>${n}</text>`);
			expect(svg).not.toMatch(/NaN|Infinity/);
		}
		expect(plate({ ...st, houses: "regio", lat: 0 })).not.toMatch(
			/NaN|Infinity/,
		);
	});
});
