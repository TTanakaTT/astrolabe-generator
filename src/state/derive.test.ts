import { afterEach, describe, expect, it, vi } from "vitest";
import { obliquity } from "../astro/astronomy";
import { DEFAULT_STATE } from "./defaults";
import { chartYear, effectiveObliquity } from "./derive";

describe("chart year", () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it("is the year of the date", () => {
		expect(chartYear({ ...DEFAULT_STATE, dt: "1850-12-31T23:59" })).toBe(1850);
		expect(chartYear({ ...DEFAULT_STATE, dt: "2100-01-01T00:00" })).toBe(2100);
	});

	it("falls back to the current year without a valid date", () => {
		vi.useFakeTimers({ now: new Date(2031, 2, 1) });
		expect(chartYear({ ...DEFAULT_STATE, dt: "" })).toBe(2031);
		expect(chartYear({ ...DEFAULT_STATE, dt: "not a date" })).toBe(2031);
	});

	it("sets the obliquity when it is computed", () => {
		const st = { ...DEFAULT_STATE, dt: "1900-06-01T12:00" };
		expect(effectiveObliquity(st)).toBe(obliquity(1900));
		expect(effectiveObliquity({ ...st, autoEps: false, eps: 24 })).toBe(24);
	});
});
