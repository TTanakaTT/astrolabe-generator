import { describe, expect, it } from "vitest";
import {
	instrumentOutline,
	ringOutline,
	THRONE_HOLE,
	throneSvg,
	throneWithHole,
} from "./throne";

const circles = (d: string) =>
	[...d.matchAll(/M(-?[\d.]+),(-?[\d.]+)A([\d.]+),/g)].map((m) => ({
		x: Number(m[1]) - Number(m[3]),
		y: Number(m[2]),
		r: Number(m[3]),
	}));

describe("throne", () => {
	it("cuts the hole through the throne", () => {
		expect(throneWithHole()).toContain(`A${THRONE_HOLE.r},${THRONE_HOLE.r}`);
		expect(throneSvg()).toMatch(/class="k m-throne" d="[^"]*A3\.6,3\.6/);
		expect(instrumentOutline(true)).toContain(throneWithHole());
	});

	it("threads the ring through the hole", () => {
		const [outer, inner] = circles(ringOutline());
		// The wire, between the two circles, passes within the hole.
		expect(outer.y + outer.r - THRONE_HOLE.y).toBeLessThan(THRONE_HOLE.r);
		expect(THRONE_HOLE.y - (inner.y + inner.r)).toBeLessThan(THRONE_HOLE.r);
		expect(outer.y + outer.r).toBeGreaterThan(THRONE_HOLE.y);
		expect(inner.y + inner.r).toBeLessThan(THRONE_HOLE.y);
	});

	it("draws the ring under the throne and its left side again over it", () => {
		const svg = throneSvg();
		const rings = [...svg.matchAll(/class="n m-ring"/g)].map((m) => m.index);
		const throne = svg.indexOf("m-throne");
		expect(rings).toHaveLength(2);
		expect(rings[0]).toBeLessThan(throne);
		expect(rings[1]).toBeGreaterThan(throne);
		expect(svg).toContain('<g clip-path="url(#throne-face)">');
		expect(svg).toContain('<g clip-path="url(#throne-left)">');
	});

	it("bevels both pieces, with one set of masks for the ring", () => {
		const svg = throneSvg({
			bevel: (_, id) => `<g><defs><mask id="${id}"/></defs>[${id}]</g>`,
			ringShadow: () => "[shadow]",
		});
		expect(svg.match(/<mask id="bv-ring"/g)).toHaveLength(1);
		expect(svg.match(/\[bv-ring\]/g)).toHaveLength(2);
		expect(svg).toContain("[bv-throne]");
		expect(svg.indexOf("[shadow]")).toBeGreaterThan(svg.indexOf("[bv-throne]"));
	});
});
