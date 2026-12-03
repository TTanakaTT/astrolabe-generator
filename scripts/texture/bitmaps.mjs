/**
 * Draws every texture in src/materials/ into a WebP bitmap beside it, in
 * src/materials/bitmaps/, for the coloured drawing on screen: a browser
 * draws an SVG full of noise filters slowly, a bitmap at once. The SVG files
 * stay the source; sources.json records which version of each the bitmap was
 * drawn from, and a test fails when one is out of date.
 *
 *   npm run texture:bitmaps
 *
 * Needs Playwright and its Chromium (npx playwright install chromium).
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const NAMES = ["texture", "mater", "throne", "ring", "rete", "rule", "alidade"];
const dir = new URL("../../src/materials/", import.meta.url);
const out = new URL("bitmaps/", dir);

const browser = await chromium.launch();
const page = await browser.newPage();
const sources = {};
for (const name of NAMES) {
	const svg = readFileSync(new URL(`${name}.svg`, dir), "utf8");
	const data = await page.evaluate(async (text) => {
		const img = new Image();
		img.src = `data:image/svg+xml,${encodeURIComponent(text)}`;
		await img.decode();
		const canvas = document.createElement("canvas");
		canvas.width = img.naturalWidth;
		canvas.height = img.naturalHeight;
		canvas.getContext("2d").drawImage(img, 0, 0);
		return canvas.toDataURL("image/webp", 0.82);
	}, svg);
	writeFileSync(
		new URL(`${name}.webp`, out),
		Buffer.from(data.split(",")[1], "base64"),
	);
	sources[name] = createHash("sha256").update(svg).digest("hex");
}
writeFileSync(
	new URL("sources.json", out),
	`${JSON.stringify(sources, null, "\t")}\n`,
);
await browser.close();
