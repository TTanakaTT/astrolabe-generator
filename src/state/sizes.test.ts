import { describe, expect, it } from "vitest";
import { frameBox } from "../drawing/dims";
import { exportSizePx } from "../drawing/scene";
import { RESOLUTIONS, SCREENS } from "./sizes";

// Every frame the drawing is saved in: with or without the throne, and with
// the ring drawn smaller on a large screen.
const FRAMES = [frameBox(true), frameBox(true, 0.8), frameBox(false)];

describe("image sizes", () => {
	it("fit the screen each is named after, filling its height", () => {
		for (const resolution of RESOLUTIONS)
			for (const f of FRAMES) {
				const size = exportSizePx({ resolution }, f);
				expect(size.w).toBeLessThanOrEqual(SCREENS[resolution].w);
				expect(size.h).toBe(SCREENS[resolution].h);
			}
	});

	it("keep the drawing's proportions", () => {
		const f = frameBox(true);
		const size = exportSizePx({ resolution: "4k" }, f);
		expect(size.w / size.h).toBeCloseTo(f.w / f.h, 2);
	});
});
