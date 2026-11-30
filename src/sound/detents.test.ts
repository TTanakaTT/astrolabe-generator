import { describe, expect, it } from "vitest";
import { detentsPassed } from "./detents";

describe("detentsPassed", () => {
	it("counts the multiples of the step crossed in either direction", () => {
		expect(detentsPassed(0.5, 0.9, 1)).toBe(0);
		expect(detentsPassed(0.5, 1.2, 1)).toBe(1);
		expect(detentsPassed(1.2, 0.5, 1)).toBe(1);
		expect(detentsPassed(-0.5, 3.5, 1)).toBe(4);
		expect(detentsPassed(10, 25, 15)).toBe(1);
	});

	it("never clicks without a step", () => {
		expect(detentsPassed(0, 10, 0)).toBe(0);
	});
});
