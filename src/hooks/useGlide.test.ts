import { describe, expect, it } from "vitest";
import { frameBetween, sameFrame } from "./useGlide";

describe("glide", () => {
	const a = { w: 300, h: 200, dx: -40, dy: 120 };
	const b = { w: 400, h: 800, dx: 0, dy: 0 };

	it("starts where the frame stood and ends at the new one", () => {
		expect(frameBetween(a, b, 0)).toEqual(a);
		expect(sameFrame(frameBetween(a, b, 1), b)).toBe(true);
	});

	it("moves quickly at first and slows down at the end", () => {
		const half = frameBetween(a, b, 0.5);
		expect(half.w).toBeGreaterThan(350);
		expect(half.w).toBeLessThan(400);
		expect(half.dy).toBeLessThan(60);
	});

	it("goes no further than the new frame", () => {
		expect(frameBetween(a, b, 1.5)).toEqual(frameBetween(a, b, 1));
	});
});
