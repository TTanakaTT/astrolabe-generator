/**
 * Makes every texture file in src/materials/ from its settings in METALS
 * (src/materials/metals.ts):
 *
 *   npm run texture
 *
 * Every file is made before any is written, and each is written beside its
 * place and then moved there, so that a failure leaves the files as they
 * were. After a change, redraw the bitmaps too (npm run texture:bitmaps).
 */
import { renameSync, writeFileSync } from "node:fs";
import { agedMetalSvg } from "../../src/materials/agedMetal.ts";
import { METALS } from "../../src/materials/metals.ts";

const dir = new URL("../../src/materials/", import.meta.url);
const files = Object.entries(METALS).map(([name, options]) => [
	name,
	`${agedMetalSvg(options)}\n`,
]);
for (const [name, svg] of files) {
	const path = new URL(`${name}.svg`, dir);
	const draft = new URL(`${name}.svg.tmp`, dir);
	writeFileSync(draft, svg);
	renameSync(draft, path);
}
