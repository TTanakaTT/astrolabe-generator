import { describe, expect, it } from "vitest";
import { scaleTicks } from "./scale";

describe("scaleTicks", () => {
	it("puts a tick every minor step and labels every major one", () => {
		const ticks = scaleTicks(0, 24, 6, 1);
		expect(ticks).toHaveLength(25);
		expect(ticks.filter((t) => t.major).map((t) => t.value)).toEqual([
			0, 6, 12, 18, 24,
		]);
		expect(ticks[12].at).toBe(0.5);
	});

	it("handles ranges that do not start on a tick and fractional steps", () => {
		const ticks = scaleTicks(0.4, 2.5, 0.5, 0.1);
		expect(ticks[0]).toEqual({ value: 0.4, at: 0, major: false });
		expect(ticks.at(-1)).toEqual({ value: 2.5, at: 1, major: true });
		expect(ticks.filter((t) => t.major).map((t) => t.value)).toEqual([
			0.5, 1, 1.5, 2, 2.5,
		]);
	});

	it("handles negative ranges", () => {
		const ticks = scaleTicks(-70, -5, 10, 5);
		expect(ticks[0].value).toBe(-70);
		expect(ticks.at(-1)?.value).toBe(-5);
		expect(ticks.filter((t) => t.major)).toHaveLength(7);
	});
});
