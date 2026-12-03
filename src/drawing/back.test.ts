import { describe, expect, it } from "vitest";
import { getChartText } from "../i18n/chart";
import { DEFAULT_STATE } from "../state/defaults";
import type { AstrolabeState } from "../state/types";
import { asrAltitude, backQuadrants, backRings, turnAlidade } from "./back";
import { RIM, ROUT } from "./constants";
import { buildScene } from "./scene";

const st: AstrolabeState = {
	...DEFAULT_STATE,
	view: "back",
	dt: "2026-06-21T12:00",
};
const back = (s: AstrolabeState) => buildScene(s, getChartText("en")).base;

describe("rings on the back", () => {
	it("lets the middle grow into the room of the rings left off", () => {
		const all = backRings(st);
		const none = backRings({
			altScale: false,
			zodiacRing: false,
			calendar: false,
			calendarCentre: "concentric",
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

describe("ʿaṣr curves", () => {
	it("give the altitude when the shadow has grown by one or two lengths", () => {
		expect(asrAltitude(90, 1)).toBeCloseTo(45);
		expect(asrAltitude(90, 2)).toBeCloseTo(26.565, 3);
		// Noon at 45°: the shadow at noon is one length, so it must reach two.
		expect(asrAltitude(45, 1)).toBeCloseTo(26.565, 3);
	});

	it("are drawn over the sine quadrant, or in its place", () => {
		const svg = back({ ...st, asr: true });
		expect(svg.match(/ASR \d/g)).toEqual(["ASR 1", "ASR 2"]);
		const alone = back({ ...st, asr: true, hourArcs: false, sineQ: false });
		expect(alone.match(/ASR 1/g)).toHaveLength(2);
		expect(backQuadrants({ ...st, asr: true, sineQ: false }).sine).toEqual([
			{ sx: -1, sy: -1 },
		]);
		expect(back(st)).not.toContain("ASR");
	});

	it("run from the rim to the vertical radius", () => {
		const svg = back({
			...st,
			asr: true,
			sineQ: false,
			hourArcs: true,
		});
		const r = backRings(st).inner;
		const lines = [
			...svg.matchAll(/<polyline class="n( dash)?" points="([^"]+)"/g),
		].filter((m) => m[2].startsWith(`${-Math.round(r * 100) / 100},0 `));
		expect(lines).toHaveLength(2);
		for (const m of lines) {
			const end = m[2].split(" ").at(-1)?.split(",").map(Number) ?? [];
			expect(end[0]).toBeCloseTo(0, 1);
			// At noon overhead, one shadow length is 45° and two are 26.57°.
			const h = m[1] ? Math.sin((26.565 * Math.PI) / 180) : Math.SQRT1_2;
			expect(end[1]).toBeCloseTo(-r * h, 1);
		}
	});
});

describe("calendar ring", () => {
	const ecc: AstrolabeState = { ...st, calendarCentre: "eccentric" };

	it("bounds the middle with its own circle when eccentric", () => {
		const r = Math.round(backRings(ecc).inner * 100) / 100;
		const circle = `<circle class="n" cx="0" cy="0" r="${r}"/>`;
		expect(back(ecc)).toContain(circle);
	});

	it("leaves the middle less room when eccentric", () => {
		expect(backRings(ecc).inner).toBeLessThan(backRings(st).inner);
		expect(backRings({ ...ecc, calendar: false }).inner).toBe(
			backRings({ ...st, calendar: false }).inner,
		);
	});

	it("is centred off the instrument towards the Sun's apogee", () => {
		const svg = back({ ...ecc, altScale: false, zodiacRing: false });
		const c = /<circle class="t" cx="(-?[\d.]+)" cy="(-?[\d.]+)"/.exec(svg);
		const x = Number(c?.[1]);
		const y = Number(c?.[2]);
		expect(Math.hypot(x, y)).toBeGreaterThan(5);
		// The apogee lies near 103° of longitude: the left is 0°, clockwise.
		const lam = (Math.atan2(x, -y) * 180) / Math.PI + 90;
		expect(lam).toBeCloseTo(103, 0);
	});
});
