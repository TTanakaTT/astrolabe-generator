import { describe, expect, it } from "vitest";
import { type ArmEnds, type ArmShape, armPath } from "./arm";

const base = { length: 200, width: 6, taper: 16, crankHub: 10, hub: 5 };
const xs = (d: string) =>
	[...d.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].map((m) => +m[1]);

describe("arm outline", () => {
	it.each([
		["straight", "both"],
		["straight", "one"],
		["crank", "both"],
		["crank", "one"],
	] as [ArmShape, ArmEnds][])(
		"draws a %s arm pointed at %s end(s)",
		(shape, ends) => {
			const d = armPath({ ...base, shape, ends });
			expect(d).toMatch(/^M0,-200/);
			expect(d).toMatch(/Z$/);
			expect(d).not.toMatch(/NaN|undefined/);
			// Only a two-ended arm reaches the far tip.
			expect(/0,200|H0V200/.test(d)).toBe(ends === "both");
		},
	);

	it("puts a cranked arm's upper half to the right of the reading edge", () => {
		const d = armPath({ ...base, shape: "crank", ends: "both" });
		expect(d).toContain("V10H0V200");
		expect(d).toContain("V-10H0Z");
		expect(Math.min(...xs(d))).toBe(-6);
	});

	it.each(["both", "one"] as ArmEnds[])(
		"swells a narrow straight arm (%s end(s)) round the boss at the centre",
		(ends) => {
			const d = armPath({ ...base, shape: "straight", ends, width: 3, hub: 5 });
			// The sides meet the boss 4 units from the centre (3-4-5).
			expect(d).toContain("V-4A5,5");
			expect(d).not.toMatch(/NaN|undefined/);
			// The boss reaches 5 units out on either side.
			const arcs = [...d.matchAll(/A5,5 0 (\d) 1/g)].map((m) => m[1]);
			expect(arcs).toEqual(ends === "both" ? ["0", "0"] : ["1"]);
		},
	);
});
