import type { Material, MaterialImages } from "../drawing/finish";
import { type AgedMetalOptions, agedMetalSvg } from "./agedMetal";
import plateTexture from "./texture.svg?raw";

/**
 * The metals of the coloured instrument. The plate is cut from the same
 * texture as the interface; every other part is older and more worn, and each
 * differs from the rest in colour, wear and finish, so that parts lying one
 * on another read as separate pieces: the cast mater and throne darker and
 * green in their hollows, the rete a redder brass, and the rule and alidade
 * marked lengthwise by the file that shaped them.
 */
export const PART_METALS: Record<
	Exclude<Material, "plate">,
	AgedMetalOptions
> = {
	mater: {
		title: "Old cast brass of the mater",
		seed: 11,
		base: "#a87a36",
		highlight: "#f2dca0",
		shade: "#3f2507",
		tarnish: "#2e1c06",
		scratches: 70,
		wear: 0.85,
		corrosion: 0.22,
		grime: 0.5,
	},
	throne: {
		title: "Old cast brass of the throne",
		seed: 17,
		base: "#94672c",
		highlight: "#eed29a",
		shade: "#361f05",
		tarnish: "#2a1904",
		scratches: 40,
		wear: 0.9,
		corrosion: 0.3,
		grime: 0.6,
	},
	ring: {
		title: "Worn brass of the ring",
		seed: 23,
		base: "#7f5d30",
		highlight: "#e8c98c",
		shade: "#2e1a05",
		tarnish: "#241503",
		scratches: 60,
		wear: 0.9,
		grime: 0.4,
	},
	rete: {
		title: "Old red brass of the rete",
		seed: 5,
		base: "#b07a35",
		highlight: "#ffe0a3",
		shade: "#45240a",
		tarnish: "#33190a",
		scratches: 60,
		wear: 0.7,
		corrosion: 0.1,
		grime: 0.35,
	},
	rule: {
		title: "Filed brass of the rule",
		seed: 31,
		base: "#bf9446",
		highlight: "#fff0c4",
		shade: "#4a2e09",
		tarnish: "#3a2408",
		scratches: 40,
		wear: 0.6,
		filing: 0.8,
		grime: 0.3,
	},
	alidade: {
		title: "Filed brass of the alidade",
		seed: 37,
		base: "#a8823f",
		highlight: "#f8e4b0",
		shade: "#3f2707",
		tarnish: "#311e06",
		scratches: 50,
		wear: 0.75,
		filing: 0.8,
		grime: 0.4,
	},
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
	if (images) return images;
	const out = { plate: svgDataUrl(plateTexture) } as MaterialImages;
	for (const [m, o] of Object.entries(PART_METALS))
		out[m as Material] = svgDataUrl(agedMetalSvg(o));
	images = out;
	return out;
}
