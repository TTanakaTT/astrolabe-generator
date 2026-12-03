import type { Material, MaterialImages } from "../drawing/finish";
import alidade from "./alidade.svg?raw";
import alidadeBitmap from "./bitmaps/alidade.webp";
import materBitmap from "./bitmaps/mater.webp";
import reteBitmap from "./bitmaps/rete.webp";
import ringBitmap from "./bitmaps/ring.webp";
import ruleBitmap from "./bitmaps/rule.webp";
import plateBitmap from "./bitmaps/texture.webp";
import throneBitmap from "./bitmaps/throne.webp";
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

/**
 * Each part's metal drawn into a bitmap from its SVG file ahead of time
 * (`npm run texture:bitmaps`), for the drawing on screen: the browser shows
 * a bitmap at once, where it works out an SVG's noise filters slowly.
 */
export const PART_BITMAPS: MaterialImages = {
	plate: plateBitmap,
	mater: materBitmap,
	throne: throneBitmap,
	ring: ringBitmap,
	rete: reteBitmap,
	rule: ruleBitmap,
	alidade: alidadeBitmap,
};
