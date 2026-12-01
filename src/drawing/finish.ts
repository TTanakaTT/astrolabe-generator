import { ROUT } from "./constants";
import { esc } from "./svg";

/**
 * The parts the instrument is made of. In colour each is cut from its own
 * piece of metal, so that parts lying on one another never look as if they
 * were one.
 */
export const MATERIALS = [
	"plate",
	"mater",
	"throne",
	"ring",
	"rete",
	"rule",
	"alidade",
] as const;
export type Material = (typeof MATERIALS)[number];

/** An image of the metal of each part: a file's address or a data URL. */
export type MaterialImages = Record<Material, string>;

/**
 * Colour of each metal, shown until its image has loaded and when an image
 * cannot be shown.
 */
export const MATERIAL_COLORS: Record<Material, string> = {
	plate: "#d4a645",
	mater: "#a87a36",
	throne: "#94672c",
	ring: "#7f5d30",
	rete: "#b07a35",
	rule: "#bf9446",
	alidade: "#a8823f",
};

/**
 * Width of one tile of texture in drawing units: wider than the whole
 * instrument, so that no part shows the texture repeating.
 */
const TILE = 2 * ROUT + 300;

/**
 * Where the shadows of the turning parts fall, in drawing units, with the
 * light from the upper left. The rule stands higher than the rete, so its
 * shadow falls further.
 */
export const SHADOW_OFFSET = {
	rete: [1.8, 2.4],
	arm: [3, 4],
} as const satisfies Record<string, readonly [number, number]>;

/** Ink of the engraving on the metal. */
const INK = "#21140a";

/**
 * Patterns that fill each part with its metal, laid in the part's own
 * coordinates so that the metal turns with the part.
 */
export function materialDefs(images: MaterialImages): string {
	const h = TILE / 2;
	return MATERIALS.map(
		(m) =>
			`<pattern id="tx-${m}" patternUnits="userSpaceOnUse" x="${-h}" y="${-h}" width="${TILE}" height="${TILE}">` +
			`<image href="${esc(images[m])}" width="${TILE}" height="${TILE}" preserveAspectRatio="none"/></pattern>`,
	).join("");
}

/** Light and shade: the shadows cast and the metal's broad sheen. */
export function shadingDefs(): string {
	return (
		'<filter id="castShadow" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.5"/></filter>' +
		// The plate lies sunk in the mater: the rim shades its upper left edge.
		'<radialGradient id="plateShade" cx="0.53" cy="0.535" r="0.52">' +
		'<stop offset="0.86" stop-color="#140b02" stop-opacity="0"/>' +
		'<stop offset="0.965" stop-color="#140b02" stop-opacity="0.32"/>' +
		'<stop offset="1" stop-color="#140b02" stop-opacity="0.6"/></radialGradient>' +
		// A broad sheen over a face, bright at the upper left.
		'<radialGradient id="sheen" cx="0.32" cy="0.28" r="0.85">' +
		'<stop offset="0" stop-color="#fff6d8" stop-opacity="0.22"/>' +
		'<stop offset="0.55" stop-color="#fff6d8" stop-opacity="0"/>' +
		'<stop offset="1" stop-color="#140b02" stop-opacity="0.25"/></radialGradient>' +
		// The whole instrument's shadow on the surface it lies on.
		'<radialGradient id="groundShade">' +
		'<stop offset="0.9" stop-color="#000" stop-opacity="0.35"/>' +
		'<stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>'
	);
}

/** The instrument's own shadow on the surface it lies on (colour only). */
export const groundShadow = () =>
	`<circle cx="4" cy="6" r="${ROUT + 8}" fill="url(#groundShade)"/>`;

/** The broad sheen over a round face of radius `r` (colour only). */
export const sheen = (r: number) =>
	`<circle r="${r}" fill="url(#sheen)" class="shade"/>`;

/** Stylesheet rules shared by both finishes, for the given stroke widths. */
function strokes(ink: string, w: number): string {
	const n = (x: number) => Math.round(x * 100) / 100;
	return (
		`.t{fill:none;stroke:${ink};stroke-width:${n(0.32 * w)}}.n{fill:none;stroke:${ink};stroke-width:${n(0.6 * w)}}` +
		`.k{fill:none;stroke:${ink};stroke-width:${n(1.1 * w)}}.dash{stroke-dasharray:3 2}.dot{fill:${ink};stroke:none}` +
		`.rl{fill:none;stroke:${ink};stroke-width:${n(0.7 * w)};fill-rule:evenodd}.rf{stroke:none;fill-rule:evenodd}` +
		`.m-ring{fill-rule:evenodd}`
	);
}

/**
 * The stylesheet for black-and-white line art, with every line `w` times as
 * thick as the default. Each part is filled white, which hides what lies
 * under it; the rule and alidade let a little show through.
 */
export function monoStyle(w: number): string {
	const n = (x: number) => Math.round(x * 100) / 100;
	const fills = MATERIALS.map((m) => `.m-${m}`).join(",");
	return (
		strokes("#000", w) +
		`${fills}{fill:#fff}.hole{fill:#fff}` +
		`.halo{paint-order:stroke;stroke:#fff;stroke-width:2.2;stroke-linejoin:round}` +
		`.re{fill:none;stroke:#000;stroke-width:${n(2.2 * w)};fill-rule:evenodd}` +
		`.rb{fill-opacity:.82;stroke:#000;stroke-width:${n(0.8 * w)}}`
	);
}

/**
 * The stylesheet for the coloured instrument: each part filled with its
 * metal (a flat colour until the image is there), the engraving in dark ink
 * at the default widths, and the cut edges dark.
 */
export function colorStyle(): string {
	const fills = MATERIALS.map(
		(m) => `.m-${m}{fill:url(#tx-${m}) ${MATERIAL_COLORS[m]}}`,
	).join("");
	return (
		strokes(INK, 1) +
		fills +
		".hole{fill:#120a03;fill-opacity:.7}" +
		// Engraved in the metal: no white ground behind the numbers.
		".halo{stroke:none}" +
		`.re{fill:none;stroke:${INK};stroke-width:1.1;fill-rule:evenodd}` +
		`.rb{stroke:${INK};stroke-width:.7}` +
		".sil{fill:#140b02;stroke:none;fill-rule:evenodd}.shade{pointer-events:none}"
	);
}
