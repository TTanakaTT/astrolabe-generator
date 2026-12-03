import { describe, expect, it } from "vitest";
import { MATERIALS } from "../drawing/finish";
import { agedMetalSvg } from "./agedMetal";
import bitmapSources from "./bitmaps/sources.json";
import { METALS } from "./metals";
import { materialImages, PART_BITMAPS, PART_FILES } from "./parts";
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

	it("has a bitmap of every file, drawn from its current version", async () => {
		const sha256 = async (text: string) => {
			const bytes = new TextEncoder().encode(text);
			const hash = await crypto.subtle.digest("SHA-256", bytes);
			return Array.from(new Uint8Array(hash), (b) =>
				b.toString(16).padStart(2, "0"),
			).join("");
		};
		const sources: Record<string, string> = bitmapSources;
		for (const m of MATERIALS) {
			const name = m === "plate" ? "texture" : m;
			expect(PART_BITMAPS[m], m).toMatch(new RegExp(`${name}\\.webp`));
			// Out of date: run npm run texture:bitmaps.
			expect(sources[name], m).toBe(await sha256(PART_FILES[m]));
		}
	});
});
