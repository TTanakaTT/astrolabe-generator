import { describe, expect, it } from "vitest";
import { scopeIds } from "./svg";

describe("scopeIds", () => {
	it("prefixes ids and the references to them", () => {
		const svg =
			'<clipPath id="cpPlate"><circle r="1"/></clipPath><g id="plate" clip-path="url(#cpPlate)"><path class="valid"/></g>';
		expect(scopeIds(svg, "p1-")).toBe(
			'<clipPath id="p1-cpPlate"><circle r="1"/></clipPath><g id="p1-plate" clip-path="url(#p1-cpPlate)"><path class="valid"/></g>',
		);
	});
});
