import { describe, expect, it } from "vitest";
import { ringOutline, throneSvg } from "./throne";

describe("throne", () => {
	it("hangs the ring through the hole in the throne", () => {
		const hole =
			/<circle class="n hole" cx="0" cy="(-?[\d.]+)" r="([\d.]+)"/.exec(
				throneSvg(),
			);
		const end = /^M(-?[\d.]+),(-?[\d.]+)A/.exec(ringOutline());
		const [holeY, holeR] = [Number(hole?.[1]), Number(hole?.[2])];
		const [x, y] = [Number(end?.[1]), Number(end?.[2])];
		// The ring's ends meet across the middle of the hole, within it.
		expect(y).toBeCloseTo(holeY);
		expect(Math.abs(x)).toBeLessThan(holeR);
	});

	it("bevels the throne and the ring and shades the throne under the ring", () => {
		const svg = throneSvg({
			bevel: (_, id) => `[${id}]`,
			ringShadow: () => "[shadow]",
		});
		expect(svg.indexOf("[bv-throne]")).toBeLessThan(svg.indexOf("[shadow]"));
		expect(svg.indexOf("[shadow]")).toBeLessThan(svg.indexOf("m-ring"));
		expect(svg.indexOf("m-ring")).toBeLessThan(svg.indexOf("[bv-ring]"));
	});
});
