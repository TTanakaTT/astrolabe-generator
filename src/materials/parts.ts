import type { Material, MaterialImages } from "../drawing/finish";
import alidade from "./alidade.svg?raw";
import mater from "./mater.svg?raw";
import rete from "./rete.svg?raw";
import ring from "./ring.svg?raw";
import rule from "./rule.svg?raw";
import plate from "./texture.svg?raw";
import throne from "./throne.svg?raw";

/**
 * The SVG file each part of the coloured astrolabe is cut from. The plate
 * shares the interface's texture; the others are older metals of their own
 * (see metals.ts for how each file is made).
 */
export const PART_FILES: Record<Material, string> = {
	plate,
	mater,
	throne,
	ring,
	rete,
	rule,
	alidade,
};

/** An SVG document as a data URL. */
export const svgDataUrl = (svg: string) =>
	`data:image/svg+xml,${encodeURIComponent(svg)}`;

let images: MaterialImages | null = null;

/**
 * Each part's metal as an SVG data URL, which a saved drawing carries within
 * itself. Made once, on first use.
 */
export function materialImages(): MaterialImages {
	images ??= Object.fromEntries(
		Object.entries(PART_FILES).map(([m, svg]) => [m, svgDataUrl(svg)]),
	) as MaterialImages;
	return images;
}
