/**
 * Writes one texture file, named on the command line, to standard output:
 *
 *   npm run texture
 *
 * makes every file in src/materials/ this way (see METALS there).
 */
import { agedMetalSvg } from "../../src/materials/agedMetal.ts";
import { METALS, type MetalFile } from "../../src/materials/metals.ts";

// Node's own types are not part of this project.
declare const process: { argv: string[]; exitCode?: number };

const name = process.argv[2] as MetalFile;
if (name in METALS) console.log(agedMetalSvg(METALS[name]));
else {
	console.error(`Name one of: ${Object.keys(METALS).join(", ")}`);
	process.exitCode = 1;
}
