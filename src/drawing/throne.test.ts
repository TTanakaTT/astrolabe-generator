import { describe, expect, it } from "vitest";
import {
	instrumentOutline,
	ringOutline,
	SHACKLE,
	shackleOutline,
	THRONE_HOLE,
	throneHeight,
	throneSvg,
	throneWithHole,
} from "./throne";

const numbers = (d: string) => (d.match(/-?[\d.]+/g) ?? []).map(Number);

describe("throne", () => {
	it("cuts the hole through the throne", () => {
		expect(throneWithHole()).toContain(`A${THRONE_HOLE.r},${THRONE_HOLE.r}`);
		expect(throneSvg()).toContain(`class="k m-throne" d="${throneWithHole()}"`);
		expect(instrumentOutline(true)).toContain(throneWithHole());
	});

	it("passes the shackle, seen edge on, through the hole", () => {
		const d = shackleOutline();
		// A bar of wire, narrower than the hole, reaching down into it.
		const halfWidth = Math.abs(Number(/^M(-?[\d.]+),/.exec(d)?.[1]));
		expect(halfWidth).toBeLessThan(THRONE_HOLE.r);
		const bottom = Number(/V(-?[\d.]+)/.exec(d)?.[1]);
		expect(Math.abs(bottom - THRONE_HOLE.y)).toBeLessThan(THRONE_HOLE.r);
	});

	it("hangs the ring, face on, from the top of the shackle", () => {
		// The ring's outer circle starts at its right: (r, centre).
		const [right, centre] = numbers(ringOutline());
		const lowest = centre + right;
		// The ring's lowest wire rests inside the shackle's top bend.
		expect(lowest).toBeGreaterThan(SHACKLE.top + SHACKLE.wire);
		expect(lowest - SHACKLE.wire).toBeCloseTo(SHACKLE.top + SHACKLE.wire);
	});

	it("hangs a smaller ring from the same place", () => {
		const [right, centre] = numbers(ringOutline(0.8));
		expect(right).toBeCloseTo(0.8 * numbers(ringOutline())[0]);
		expect(centre + right).toBeCloseTo(
			numbers(ringOutline())[1] + numbers(ringOutline())[0],
		);
		expect(throneHeight(0.8)).toBeCloseTo(throneHeight() - (0.4 * right) / 0.8);
		expect(throneSvg(undefined, 0.8)).toContain(ringOutline(0.8));
	});

	it("draws the ring, then the throne, then the shackle over both", () => {
		const svg = throneSvg();
		const ring = svg.indexOf(ringOutline());
		const throne = svg.indexOf("m-throne");
		const shackle = svg.indexOf(shackleOutline());
		expect(ring).toBeLessThan(throne);
		expect(throne).toBeLessThan(shackle);
	});

	it("bevels every piece and shades the throne under the shackle", () => {
		const svg = throneSvg({
			bevel: (_, id) => `[${id}]`,
			shackleShadow: () => "[shadow]",
		});
		for (const id of ["bv-ring", "bv-throne", "bv-shackle"])
			expect(svg).toContain(`[${id}]`);
		expect(svg).toContain('<g clip-path="url(#throne-face)">[shadow]</g>');
		expect(svg.indexOf("[shadow]")).toBeLessThan(svg.indexOf("[bv-shackle]"));
	});
});
