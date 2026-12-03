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
 * The colours of the light and shade on the metal. The engraving is black;
 * the edges of the parts are a darker brass, as is every shadow, and anything
 * struck into the metal or raised above it has a light edge.
 */
const EDGE = "rgba(52,32,6,.62)";
const DARK = "#2c1a05";
const STRUCK = "#fff6d6";

/** Where the instrument's shadow falls on the surface it lies on. */
const GROUND_OFFSET = [3, 5] as const;

/**
 * How far below an engraved line its light edge shows, in drawing units:
 * the lower wall of the groove catches the light from above.
 */
export const GROOVE_OFFSET = [0, 0.5] as const;

/** How far towards the light a raised part's lit edge shows. */
export const RIM_OFFSET = [-0.6, -0.8] as const;

/** The parts seen from behind on the back, whose metal is shown turned over. */
const TURNED: readonly Material[] = ["mater", "throne", "ring"];

/**
 * Patterns that fill each part with its metal, laid in the part's own
 * coordinates so that the metal turns with the part. The parts seen from
 * behind on the back also get their metal turned over (`tx-<part>-r`).
 */
export function materialDefs(images: MaterialImages): string {
	const h = TILE / 2;
	const pattern = (m: Material, id: string, turn: string) =>
		`<pattern id="${id}" patternUnits="userSpaceOnUse" x="${-h}" y="${-h}" width="${TILE}" height="${TILE}"${turn}>` +
		`<image href="${esc(images[m])}" width="${TILE}" height="${TILE}" preserveAspectRatio="none"/></pattern>`;
	return (
		MATERIALS.map((m) => pattern(m, `tx-${m}`, "")).join("") +
		TURNED.map((m) =>
			pattern(m, `tx-${m}-r`, ' patternTransform="scale(-1 1)"'),
		).join("")
	);
}

/** Light and shade: the shadows cast, and the shade of the sunk plate. */
export function shadingDefs(): string {
	return (
		'<filter id="castShadow" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.5"/></filter>' +
		'<filter id="groundShadow" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="3"/></filter>' +
		// The plate lies sunk in the mater: the rim shades its upper left edge.
		'<radialGradient id="plateShade" cx="0.53" cy="0.535" r="0.52">' +
		`<stop offset="0.86" stop-color="${DARK}" stop-opacity="0"/>` +
		`<stop offset="0.965" stop-color="${DARK}" stop-opacity="0.3"/>` +
		`<stop offset="1" stop-color="${DARK}" stop-opacity="0.55"/></radialGradient>`
	);
}

/**
 * What the light gives the fixed pieces, whose outlines are `outlines` (SVG
 * paths): their one shadow on the surface they lie on, and their edge
 * towards the light. Lay it under them.
 */
export function fixedLight(outlines: readonly string[]): string {
	const sil = outlines.map((d) => `<path class="sil" d="${d}"/>`).join("");
	return (
		`<g opacity="0.4" filter="url(#groundShadow)"><g transform="translate(${GROUND_OFFSET[0]} ${GROUND_OFFSET[1]})">${sil}</g></g>` +
		litEdge(sil, 0)
	);
}

/**
 * The light edges of the deep lines (and the numbers) cut into a piece of
 * artwork: the same lines again, moved down a little. Lay it over the
 * artwork.
 */
export const grooves = (art: string, rot = 0) =>
	`<g class="gl" transform="${lightTransform(GROOVE_OFFSET, rot)}">${grooveArt(art)}</g>`;

/**
 * The artwork that `grooves` draws, before it is moved: only the deep lines
 * and the text, which are all that show of it.
 */
export function grooveArt(art: string): string {
	return art
		.replace(/ id="[^"]*"/g, "")
		.replace(/<(?:line|circle|path|polyline|rect)\b[^>]*\/>/g, (el) =>
			/ class="(?:n|k)(?: dash)?"/.test(el) ? el : "",
		);
}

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
 * metal (a flat colour until the image is there), the engraving black at the
 * default widths, and the edges of the parts a darker brass. On the back,
 * `back`, the parts seen from behind show their metal turned over.
 */
export function colorStyle(back = false): string {
	const fills = MATERIALS.map((m) => {
		const id = back && TURNED.includes(m) ? `tx-${m}-r` : `tx-${m}`;
		return `.m-${m}{fill:url(#${id}) ${MATERIAL_COLORS[m]}}`;
	}).join("");
	return (
		strokes("#000", 1) +
		fills +
		`.hole{fill:${DARK};fill-opacity:.7}` +
		// Engraved in the metal: no white ground behind the numbers.
		".halo{stroke:none}" +
		`.re{fill:none;stroke:${EDGE};stroke-width:.8;fill-rule:evenodd}` +
		`.rb,.k[class*="m-"],.n[class*="m-"],.edge{stroke:${EDGE}}.rb{stroke-width:.6}` +
		`.sil{fill:${DARK};stroke:none;fill-rule:evenodd}.lit .sil{fill:${STRUCK}}` +
		".shade,.gl,.lit{pointer-events:none}" +
		// The light edges of the grooves: the deep lines and the numbers.
		`.gl .n,.gl .k{stroke:${STRUCK};stroke-opacity:.45}.gl .n{stroke-width:.38}.gl .k{stroke-width:.65}` +
		".gl .edge{display:none}" +
		`.gl text{fill:${STRUCK};fill-opacity:.3}`
	);
}
