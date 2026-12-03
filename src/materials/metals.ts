import type { AgedMetalOptions } from "./agedMetal";

/**
 * How each texture file in this folder is made (see scripts/texture/make.mjs).
 *
 * `texture` is the interface's own brass, which the plate of the coloured
 * astrolabe is cut from too. Every other part is older and more worn, and
 * differs from the rest in colour, wear and finish, so that parts lying one
 * on another read as separate pieces: the cast mater and throne darker and
 * grimy, the rete a redder brass, and the rule and alidade marked lengthwise
 * by the file that shaped them. Their scratches are many and fine.
 */
export const METALS = {
	texture: { seed: 3, scratches: 24, title: "Aged brass" },
	mater: {
		title: "Old cast brass of the mater",
		seed: 11,
		base: "#b08340",
		highlight: "#f2dca0",
		shade: "#3f2507",
		tarnish: "#2e1c06",
		scratches: 420,
		scratchScale: 0.1,
		wear: 0.75,
		grime: 0.3,
	},
	throne: {
		title: "Old cast brass of the throne",
		seed: 17,
		base: "#94672c",
		highlight: "#eed29a",
		shade: "#361f05",
		tarnish: "#2a1904",
		scratches: 300,
		scratchScale: 0.1,
		wear: 0.9,
		grime: 0.6,
	},
	ring: {
		title: "Worn brass of the ring",
		seed: 23,
		base: "#7f5d30",
		highlight: "#e8c98c",
		shade: "#2e1a05",
		tarnish: "#241503",
		scratches: 300,
		scratchScale: 0.08,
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
		scratches: 360,
		scratchScale: 0.1,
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
		scratches: 300,
		scratchScale: 0.1,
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
		scratches: 340,
		scratchScale: 0.1,
		wear: 0.75,
		filing: 0.8,
		grime: 0.4,
	},
} as const satisfies Record<string, AgedMetalOptions>;

/** The name of a texture file in this folder, without `.svg`. */
export type MetalFile = keyof typeof METALS;
