import { describe, expect, it } from "vitest";
import { frameBox, reteBox } from "./dims";
import { bestOrientation, type PartFrames, separationLayout } from "./layout";

const frames: PartFrames = { plate: frameBox(true), rete: reteBox(220) };
const P = frames.plate;
const RB = frames.rete;

describe("separation layout", () => {
	it("keeps the rete on the plate at the start", () => {
		for (const o of ["row", "column"] as const) {
			const l = separationLayout(0, o, frames);
			expect(l.plate).toEqual({ x: 0, y: 0 });
			expect(l.rete).toEqual({ x: 0, y: 0 });
			expect(l.viewBox).toEqual(P);
		}
	});

	it("moves the parts apart without overlap when fully separated", () => {
		const row = separationLayout(1, "row", frames);
		expect(row.plate.y).toBe(0);
		expect(row.rete.x).toBe(-row.plate.x);
		expect(row.plate.x + P.x + P.w).toBeLessThan(row.rete.x + RB.x);
		expect(row.viewBox.h).toBe(P.h);

		const col = separationLayout(1, "column", frames);
		expect(col.plate.x).toBe(0);
		expect(col.plate.y + P.y + P.h).toBeLessThan(col.rete.y + RB.y);
		expect(col.viewBox.w).toBe(P.w);
	});

	it("frames both parts at every step", () => {
		for (const t of [0.25, 0.5, 0.75]) {
			const l = separationLayout(t, "row", frames);
			expect(l.viewBox.x).toBeCloseTo(l.plate.x + P.x);
			expect(l.viewBox.x + l.viewBox.w).toBeCloseTo(
				Math.max(l.plate.x + P.x + P.w, l.rete.x + RB.x + RB.w),
			);
		}
	});

	it("lays the parts along the longer side of the frame", () => {
		expect(bestOrientation(1200, 600, frames)).toBe("row");
		expect(bestOrientation(390, 800, frames)).toBe("column");
	});

	it("leaves no room for the throne when it is not shown", () => {
		const bare = frameBox(false);
		expect(bare.h).toBe(bare.w);
		expect(bare.y + bare.h).toBe(P.y + P.h);
		expect(P.h).toBeGreaterThan(bare.h);
	});
});
