import { describe, expect, it } from "vitest";
import { getChartText } from "../i18n/chart";
import { DEFAULT_STATE } from "../state/defaults";
import { computeSun } from "../state/derive";
import type { AstrolabeState } from "../state/types";
import { backQuadrants, backRings, turnAlidade } from "./back";
import { RIM, ROUT } from "./constants";
import { buildScene } from "./scene";

const st: AstrolabeState = {
	...DEFAULT_STATE,
	view: "back",
	dt: "2026-06-21T12:00",
};
const back = (s: AstrolabeState) =>
	buildScene(s, getChartText("en"), computeSun(s)).base;

describe("rings on the back", () => {
	it("lets the middle grow into the room of the rings left off", () => {
		const all = backRings(st);
		const none = backRings({
			altScale: false,
			zodiacRing: false,
			calendar: false,
		});
		expect(none.inner).toBe(ROUT - RIM);
		expect(all.inner).toBeLessThan(none.inner);

		const noAlt = backRings({ ...st, altScale: false });
		expect(noAlt.zodiac).toBe(ROUT - RIM);
		expect(noAlt.inner).toBeGreaterThan(all.inner);
	});

	it("draws the shadow square larger without the altitude scale", () => {
		const corner = (s: AstrolabeState) =>
			Number(/<path class="n" d="M(-?[\d.]+),0V/.exec(back(s))?.[1]);
		expect(corner({ ...st, altScale: false })).toBeLessThan(corner(st));
	});
});

describe("quadrants on the back", () => {
	it("keeps each drawing in its own place when all are shown", () => {
		expect(backQuadrants(st)).toEqual({
			sine: [{ sx: -1, sy: -1 }],
			arcs: [{ sx: 1, sy: -1 }],
			shadow: [1],
		});
	});

	it("mirrors one quadrant into the other's place when that is off", () => {
		expect(backQuadrants({ ...st, hourArcs: false }).sine).toEqual([
			{ sx: -1, sy: -1 },
			{ sx: 1, sy: -1 },
		]);
		expect(backQuadrants({ ...st, sineQ: false }).arcs).toEqual([
			{ sx: 1, sy: -1 },
			{ sx: -1, sy: -1 },
		]);
	});

	it("mirrors the upper half down when the shadow square is off", () => {
		const q = backQuadrants({ ...st, shadow: false });
		expect(q.sine).toEqual([
			{ sx: -1, sy: -1 },
			{ sx: -1, sy: 1 },
		]);
		expect(q.arcs).toEqual([
			{ sx: 1, sy: -1 },
			{ sx: 1, sy: 1 },
		]);
		expect(q.shadow).toEqual([]);
		const one = backQuadrants({ ...st, shadow: false, hourArcs: false });
		expect(one.sine).toHaveLength(4);
		const svg = back({ ...st, shadow: false });
		expect(svg).toMatch(/ 0 0 1 [\d.]+,[\d.]+"/);
		expect(svg).not.toMatch(/NaN|Infinity|undefined/);
	});

	it("fills the upper half with the shadow square turned upside down", () => {
		const q = backQuadrants({ ...st, sineQ: false, hourArcs: false });
		expect(q).toEqual({ sine: [], arcs: [], shadow: [1, -1] });
		const svg = back({ ...st, sineQ: false, hourArcs: false });
		expect(svg.match(/UMBRA RECTA/g)).toHaveLength(4);
		expect(svg).not.toMatch(/NaN|Infinity|undefined/);
	});

	it("draws the mirrored curves with their arcs bent the other way", () => {
		const svg = back({ ...st, sineQ: false });
		expect(svg).toMatch(/ 0 0 0 [\d.]+,-/);
		expect(svg).toMatch(/ 0 0 1 -[\d.]+,-/);
	});
});

describe("turning the alidade", () => {
	it("turns the sighted altitude against the drag", () => {
		expect(turnAlidade(30, 10)).toBe(20);
		expect(turnAlidade(30, -10)).toBe(40);
	});

	it("keeps the altitude between −90° and 90°, reading from either end", () => {
		expect(turnAlidade(85, -10)).toBe(-85);
		expect(turnAlidade(-85, 10)).toBe(85);
		expect(turnAlidade(0, 720)).toBe(0);
	});
});
