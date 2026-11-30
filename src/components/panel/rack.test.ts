import { describe, expect, it } from "vitest";
import { rackTopHidden } from "./rack";

describe("rackTopHidden", () => {
	it("is true once the rack's top is above its place", () => {
		expect(rackTopHidden(10, 24)).toBe(true);
		expect(rackTopHidden(-300, 24)).toBe(true);
	});

	it("is false while the rack's top is at or below its place", () => {
		expect(rackTopHidden(24, 24)).toBe(false);
		expect(rackTopHidden(400, 24)).toBe(false);
	});

	it("takes a margin it cannot read as none", () => {
		expect(rackTopHidden(-1, Number.NaN)).toBe(true);
		expect(rackTopHidden(0, Number.NaN)).toBe(false);
	});
});
