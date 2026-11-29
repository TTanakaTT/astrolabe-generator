import { describe, expect, it } from "vitest";
import { VIEW_BOX } from "./constants";
import { bestOrientation, RETE_BOX, separationLayout } from "./layout";

describe("separation layout", () => {
	it("keeps the rete on the plate at the start", () => {
		for (const o of ["row", "column"] as const) {
			const l = separationLayout(0, o);
			expect(l.plate).toEqual({ x: 0, y: 0 });
			expect(l.rete).toEqual({ x: 0, y: 0 });
			expect(l.viewBox).toEqual(VIEW_BOX);
		}
	});

	it("moves the parts apart without overlap when fully separated", () => {
		const row = separationLayout(1, "row");
		expect(row.plate.y).toBe(0);
		expect(row.rete.x).toBe(-row.plate.x);
		expect(row.plate.x + VIEW_BOX.x + VIEW_BOX.w).toBeLessThan(
			row.rete.x + RETE_BOX.x,
		);
		expect(row.viewBox.h).toBe(VIEW_BOX.h);

		const col = separationLayout(1, "column");
		expect(col.plate.x).toBe(0);
		expect(col.plate.y + VIEW_BOX.y + VIEW_BOX.h).toBeLessThan(
			col.rete.y + RETE_BOX.y,
		);
		expect(col.viewBox.w).toBe(VIEW_BOX.w);
	});

	it("frames both parts at every step", () => {
		for (const t of [0.25, 0.5, 0.75]) {
			const l = separationLayout(t, "row");
			expect(l.viewBox.x).toBeCloseTo(l.plate.x + VIEW_BOX.x);
			expect(l.viewBox.x + l.viewBox.w).toBeCloseTo(
				Math.max(
					l.plate.x + VIEW_BOX.x + VIEW_BOX.w,
					l.rete.x + RETE_BOX.x + RETE_BOX.w,
				),
			);
		}
	});

	it("lays the parts along the longer side of the frame", () => {
		expect(bestOrientation(1200, 600)).toBe("row");
		expect(bestOrientation(390, 800)).toBe("column");
	});
});
