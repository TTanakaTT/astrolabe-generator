import { describe, expect, it } from "vitest";
import { MATERIALS } from "../drawing/finish";
import { materialImages } from "./parts";
import plateTexture from "./texture.svg?raw";

describe("materialImages", () => {
	it("gives every part its own metal as an SVG data URL", () => {
		const images = materialImages();
		const urls = MATERIALS.map((m) => images[m]);
		for (const url of urls) expect(url).toMatch(/^data:image\/svg\+xml,/);
		expect(new Set(urls).size).toBe(MATERIALS.length);
	});

	it("cuts the plate from the interface's texture", () => {
		const svg = decodeURIComponent(
			materialImages().plate.replace(/^data:image\/svg\+xml,/, ""),
		);
		expect(svg).toBe(plateTexture);
	});
});
