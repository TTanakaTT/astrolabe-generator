import { describe, expect, it } from "vitest";
import { MATERIALS } from "../drawing/finish";
import { agedMetalSvg } from "./agedMetal";
import { METALS } from "./metals";
import { materialImages, PART_FILES } from "./parts";
import plateTexture from "./texture.svg?raw";

describe("part textures", () => {
	it("gives every part its own metal as an SVG data URL", () => {
		const images = materialImages();
		const urls = MATERIALS.map((m) => images[m]);
		for (const url of urls) expect(url).toMatch(/^data:image\/svg\+xml,/);
		expect(new Set(urls).size).toBe(MATERIALS.length);
	});

	it("cuts the plate from the interface's texture", () => {
		expect(PART_FILES.plate).toBe(plateTexture);
	});

	it("keeps every file as `npm run texture` makes it", () => {
		for (const m of MATERIALS) {
			const name = m === "plate" ? "texture" : m;
			expect(`${PART_FILES[m].trimEnd()}`, m).toBe(agedMetalSvg(METALS[name]));
		}
	});

	it("leaves the mater and the throne free of verdigris", () => {
		for (const m of ["mater", "throne"] as const)
			expect(PART_FILES[m]).not.toContain("verdigris");
	});
});
