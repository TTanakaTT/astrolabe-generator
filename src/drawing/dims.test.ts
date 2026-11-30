import { describe, expect, it } from "vitest";
import { RIM, ROUT, W_DEG, W_HOUR } from "./constants";
import { frontDims } from "./dims";

describe("front dimensions", () => {
	const edge = ROUT - RIM;

	it("fits the plate inside both scales on the limb", () => {
		const d = frontDims({ hourStyle: "roman", degStyle: "360" });
		expect(d).toEqual({
			R: edge - W_DEG - W_HOUR,
			R1: edge - W_DEG,
			R2: edge,
			reach: edge - W_DEG,
		});
	});

	it("gives the width of a scale left off to the plate", () => {
		const noHours = frontDims({ hourStyle: "none", degStyle: "360" });
		expect(noHours.R).toBe(edge - W_DEG);
		// The rule and the index pointer reach across the degree scale instead.
		expect(noHours.reach).toBe(edge);

		const noDegrees = frontDims({ hourStyle: "roman", degStyle: "none" });
		expect(noDegrees.R).toBe(edge - W_HOUR);
		expect(noDegrees.reach).toBe(edge);

		const bare = frontDims({ hourStyle: "none", degStyle: "none" });
		expect(bare.R).toBe(edge);
		expect(bare.reach).toBe(edge);
	});
});
