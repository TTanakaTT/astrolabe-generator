/**
 * Writes the default texture, a tile of aged brass, to standard output:
 *
 *   npm run texture
 *
 * which saves it as src/materials/texture.svg.
 */
import { agedMetalSvg } from "../../src/materials/agedMetal.ts";

console.log(agedMetalSvg({ seed: 3, scratches: 24, title: "Aged brass" }));
