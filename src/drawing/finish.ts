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
	mater: "#b08340",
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

/**
 * The colours on the metal, as on the panel's plates: no pure black. The
 * engraving is dark brass (the panel's --etched), every edge and shadow a
 * darker brass, and anything struck into the metal has a light edge below it
 * (the panel's --struck).
 */
export const INK = "#3d2a0e";
const EDGE = "rgba(52,32,6,.62)";
const DARK = "#2c1a05";
const STRUCK = "#fff6d6";

/**
 * How far below an engraved line its light edge shows, in drawing units:
 * the lower wall of the groove catches the light from above.
 */
export const GROOVE_OFFSET = [0, 0.5] as const;

/** How far towards the light a raised part's lit edge shows. */
export const RIM_OFFSET = [-0.6, -0.8] as const;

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

/** Light and shade: the shadows cast, the sheen and the gloss of the metal. */
export function shadingDefs(): string {
	return (
		'<filter id="castShadow" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.5"/></filter>' +
		// The plate lies sunk in the mater: the rim shades its upper left edge.
		'<radialGradient id="plateShade" cx="0.53" cy="0.535" r="0.52">' +
		`<stop offset="0.86" stop-color="${DARK}" stop-opacity="0"/>` +
		`<stop offset="0.965" stop-color="${DARK}" stop-opacity="0.3"/>` +
		`<stop offset="1" stop-color="${DARK}" stop-opacity="0.55"/></radialGradient>` +
		// A broad sheen over a face, bright at the upper left.
		'<radialGradient id="sheen" cx="0.32" cy="0.28" r="0.85">' +
		`<stop offset="0" stop-color="${STRUCK}" stop-opacity="0.22"/>` +
		`<stop offset="0.55" stop-color="${STRUCK}" stop-opacity="0"/>` +
		`<stop offset="1" stop-color="${DARK}" stop-opacity="0.25"/></radialGradient>` +
		// The gloss over the whole instrument, laid in the drawing's own
		// coordinates so that it stays with the light as the parts turn: a
		// bright highlight at the upper left, dying away across the face.
		`<radialGradient id="gloss" gradientUnits="userSpaceOnUse" cx="${-0.42 * ROUT}" cy="${-0.5 * ROUT}" r="${1.6 * ROUT}">` +
		'<stop offset="0" stop-color="#fffbe8" stop-opacity="0.75"/>' +
		'<stop offset="0.16" stop-color="#fff3cc" stop-opacity="0.38"/>' +
		'<stop offset="0.42" stop-color="#fff3cc" stop-opacity="0"/>' +
		`<stop offset="0.75" stop-color="${DARK}" stop-opacity="0.18"/>` +
		`<stop offset="1" stop-color="${DARK}" stop-opacity="0.32"/></radialGradient>` +
		// The glint of the light on polished metal, at the upper left.
		`<radialGradient id="glint" gradientUnits="userSpaceOnUse" cx="${-0.45 * ROUT}" cy="${-0.5 * ROUT}" r="${0.75 * ROUT}">` +
		'<stop offset="0" stop-color="#fffbea" stop-opacity="0.3"/>' +
		'<stop offset="0.45" stop-color="#fffbea" stop-opacity="0.08"/>' +
		'<stop offset="1" stop-color="#fffbea" stop-opacity="0"/></radialGradient>' +
		// The lit upper left edge of the instrument.
		`<linearGradient id="rimLight" gradientUnits="userSpaceOnUse" x1="${-ROUT}" y1="${-ROUT}" x2="${ROUT}" y2="${ROUT}">` +
		`<stop offset="0" stop-color="${STRUCK}" stop-opacity="0.9"/>` +
		`<stop offset="0.45" stop-color="${STRUCK}" stop-opacity="0"/></linearGradient>` +
		// The whole instrument's shadow on the surface it lies on.
		'<radialGradient id="groundShade">' +
		`<stop offset="0.9" stop-color="${DARK}" stop-opacity="0.4"/>` +
		`<stop offset="1" stop-color="${DARK}" stop-opacity="0"/></radialGradient>`
	);
}

/** The instrument's own shadow on the surface it lies on (colour only). */
export const groundShadow = () =>
	`<circle cx="4" cy="6" r="${ROUT + 8}" fill="url(#groundShade)"/>`;

/** The broad sheen over a round face of radius `r` (colour only). */
export const sheen = (r: number) =>
	`<circle r="${r}" fill="url(#sheen)" class="shade"/>`;

/** The lit edge round the upper left of a round face of radius `r`. */
export const rimLight = (r: number) =>
	`<circle r="${r - 0.7}" fill="none" stroke="url(#rimLight)" stroke-width="1.2" class="shade"/>`;

/**
 * The gloss laid over the assembled instrument, over the outline `outline`
 * (an SVG path) so that the surface it lies on is left alone.
 */
export const gloss = (outline: string) =>
	`<path d="${outline}" fill="url(#gloss)" class="gloss"/><path d="${outline}" fill="url(#glint)" class="shade"/>`;

/**
 * The light edges of the deep lines (and the numbers) cut into a piece of
 * artwork: the same artwork again, moved down a little, with everything
 * else in it hidden by the stylesheet. Lay it over the artwork.
 */
export const grooves = (art: string, rot = 0) =>
	`<g class="gl" transform="${lightTransform(GROOVE_OFFSET, rot)}">${grooveArt(art)}</g>`;

/** The artwork that `grooves` draws, before it is moved. */
export const grooveArt = (art: string) => art.replace(/ id="[^"]*"/g, "");

/**
 * Transform of something the light gives a turning part (its shadow, its
 * lit edge, the light edges of its grooves): moved by `offset` however the
 * part is turned by `rot`, since the light stays put.
 */
export const lightTransform = (
	offset: readonly [number, number],
	rot: number,
) =>
	`translate(${offset[0]} ${offset[1]})${rot ? ` rotate(${Math.round(rot * 100) / 100})` : ""}`;

/** The shadow a turning part casts: its outline, blurred and moved away from the light. */
export const castShadow = (
	silhouette: string,
	offset: readonly [number, number],
	rot: number,
) =>
	`<g opacity="0.45" filter="url(#castShadow)"><g transform="${lightTransform(offset, rot)}">${silhouette}</g></g>`;

/** The lit edge of a raised part: its outline in light, peeping out towards the light. */
export const litEdge = (silhouette: string, rot: number) =>
	`<g class="lit" opacity="0.7"><g transform="${lightTransform(RIM_OFFSET, rot)}">${silhouette}</g></g>`;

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
	const hidden = [
		".t",
		".dot",
		".sil",
		".shade",
		".gloss",
		".re",
		".rb",
		".rf",
		".hole",
		'[class*="m-"]',
	]
		.map((c) => `.gl ${c}`)
		.join(",");
	return (
		strokes(INK, 1) +
		fills +
		`.hole{fill:${DARK};fill-opacity:.7}` +
		// Engraved in the metal: no white ground behind the numbers.
		".halo{stroke:none}" +
		`.re{fill:none;stroke:${EDGE};stroke-width:.8;fill-rule:evenodd}` +
		`.rb{stroke:${EDGE};stroke-width:.6}` +
		`.sil{fill:${DARK};stroke:none;fill-rule:evenodd}.lit .sil{fill:${STRUCK}}` +
		".shade,.gloss,.gl,.lit{pointer-events:none}.gloss{mix-blend-mode:soft-light}" +
		// The light edges of the grooves: the deep lines and the numbers only.
		`${hidden}{display:none}` +
		`.gl .n,.gl .k{stroke:${STRUCK};stroke-opacity:.4}.gl .n{stroke-width:.38}.gl .k{stroke-width:.65}` +
		`.gl text{fill:${STRUCK};fill-opacity:.25}`
	);
}
