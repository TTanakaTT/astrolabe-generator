import { describe, expect, it } from "vitest";
import { exportSizeMm } from "../drawing/scene";
import { DEFAULT_STATE } from "./defaults";
import { DIAMETERS, nearestDiameter } from "./sizes";

/** A5, A4 and A3 less margins of 10 mm, in millimetres. */
const SHEETS = [
	{ w: 148 - 20, h: 210 - 20 },
	{ w: 210 - 20, h: 297 - 20 },
	{ w: 297 - 20, h: 420 - 20 },
];

describe("sizes", () => {
	it("fit each on its sheet of paper, throne included", () => {
		DIAMETERS.forEach((diameter, i) => {
			const size = exportSizeMm({ ...DEFAULT_STATE, diameter, throne: true });
			expect(size.w).toBeLessThanOrEqual(SHEETS[i].w);
			expect(size.h).toBeLessThanOrEqual(SHEETS[i].h);
		});
	});

	it("start at the size for A4", () => {
		expect(DEFAULT_STATE.diameter).toBe(DIAMETERS[1]);
	});

	it("take the nearest size for any other diameter", () => {
		expect(nearestDiameter(20)).toBe(120);
		expect(nearestDiameter(200)).toBe(180);
		expect(nearestDiameter(240)).toBe(260);
		expect(nearestDiameter(2000)).toBe(260);
	});
});
