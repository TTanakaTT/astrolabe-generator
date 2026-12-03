import { PIN_R, ROUT } from "./constants";
import type { Box } from "./dims";
import { circ, esc } from "./svg";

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
 * shadow falls further; the shackle lies on the throne.
 */
export const SHADOW_OFFSET = {
	rete: [1.8, 2.4],
	arm: [3, 4],
	ring: [1.2, 1.6],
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
 * Where an engraved line's light edge shows, in drawing units: the wall of
 * the groove away from the light (upper left) catches it, so the edge lies
 * below and to the right of the line, along the lines that run every way.
 */
export const GROOVE_OFFSET = [0.3, 0.4] as const;

/**
 * Width of the bevel on a part's edge, in drawing units: the edge towards
 * the light (upper left) catches it, the edge away from it is in shade.
 */
const BEVEL = 1.1;
/** Direction away from the light, a unit vector. */
const AWAY = [0.6, 0.8] as const;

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

/**
 * Light and shade: the shadows cast, and the shade of the sunk plate. The
 * shadows a part casts are blurred within the drawing's frame `frame`, not
 * within the part's own bounds, which for a narrow part (the rule, the
 * shackle) would cut the blur off short of its edge.
 */
export function shadingDefs(frame: Box): string {
	const m = 10;
	return (
		`<filter id="castShadow" filterUnits="userSpaceOnUse" x="${frame.x - m}" y="${frame.y - m}" width="${frame.w + 2 * m}" height="${frame.h + 2 * m}"><feGaussianBlur stdDeviation="1.5"/></filter>` +
		'<filter id="groundShadow" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="3"/></filter>' +
		// The pin's head is small, so its shadow needs room of its own.
		'<filter id="pinShadow" filterUnits="userSpaceOnUse" x="-12" y="-12" width="24" height="24"><feGaussianBlur stdDeviation="0.8"/></filter>' +
		// The plate lies sunk in the mater: the rim shades its upper left edge.
		'<radialGradient id="plateShade" cx="0.53" cy="0.535" r="0.52">' +
		`<stop offset="0.86" stop-color="${DARK}" stop-opacity="0"/>` +
		`<stop offset="0.965" stop-color="${DARK}" stop-opacity="0.3"/>` +
		`<stop offset="1" stop-color="${DARK}" stop-opacity="0.55"/></radialGradient>`
	);
}

/** Outlines (SVG paths) as the silhouette of a part. */
export const silhouetteOf = (outlines: readonly string[]) =>
	outlines.map((d) => `<path class="sil" d="${d}"/>`).join("");

/**
 * The one shadow the fixed pieces, whose outlines are `outlines` (SVG
 * paths), cast on the surface they lie on. Lay it under them.
 */
export const groundShadow = (outlines: readonly string[]) =>
	`<g opacity="0.4" filter="url(#groundShadow)"><g transform="translate(${GROUND_OFFSET[0]} ${GROUND_OFFSET[1]})">${silhouetteOf(outlines)}</g></g>`;

/**
 * The bevel round the edge of a part whose outline is `silhouette`, turned
 * by `rot`: a light band inside its edge towards the light, a dark band
 * inside its edge away from it. It lies within the part, so it shows on
 * whatever the part lies on. Each band is the part less the part moved
 * away from its edge. `id` names its masks, and must be unique in the page.
 *
 * The moved copies are marked `data-shift` (1 for the light band, −1 for
 * the dark), so that the bevel can follow the part as it turns by setting
 * their `transform` to `bevelShift(rot, shift)`, without drawing it anew.
 */
export function bevel(silhouette: string, id: string, rot = 0): string {
	const shape = silhouette.replace(/ class="sil"/g, "");
	const band = (name: string, sign: number) =>
		`<mask id="${id}-${name}" maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="4000" height="4000">` +
		`<g fill="#fff" fill-rule="evenodd">${shape}</g>` +
		`<g fill="#000" fill-rule="evenodd" data-shift="${sign}" transform="${bevelShift(rot, sign)}">${shape}</g></mask>`;
	return (
		`<g class="bevel"><defs>${band("hi", 1)}${band("lo", -1)}</defs>` +
		`<g mask="url(#${id}-hi)" fill="${STRUCK}" fill-opacity="0.55" fill-rule="evenodd">${shape}</g>` +
		`<g mask="url(#${id}-lo)" fill="${DARK}" fill-opacity="0.4" fill-rule="evenodd">${shape}</g></g>`
	);
}

/**
 * Transform of the moved copy of a part in one band of its bevel (see
 * `bevel`), for the part turned by `rot`: away from the light for the light
 * band (`shift` 1), towards it for the dark band (−1).
 */
export function bevelShift(rot: number, shift: number): string {
	const [dx, dy] = awayFrom(rot, shift * BEVEL);
	return `translate(${dx} ${dy})`;
}

/**
 * A step of `length` away from the light, in the frame of a part turned by
 * `rot`.
 */
function awayFrom(rot: number, length: number): [number, number] {
	const a = (-rot * Math.PI) / 180;
	const n = (x: number) => Math.round(x * 1000) / 1000;
	return [
		n((AWAY[0] * Math.cos(a) - AWAY[1] * Math.sin(a)) * length),
		n((AWAY[0] * Math.sin(a) + AWAY[1] * Math.cos(a)) * length),
	];
}

/** How far the pin's head stands above the arm it holds, as the length of its shadow. */
const PIN_SHADOW = 1.6;

/**
 * The head of the pin through the centre, in black and white. It holds the
 * arm (and the rete under it) to the plate.
 */
export const pinHead = () => circ(0, 0, PIN_R, "n m-ring");

/**
 * The head of the pin, in colour: the shadow it casts on the arm, the head
 * itself, and the bevel of its edge. It is round, so it looks the same
 * however the arm turns, and is drawn unturned. `id` names the bevel's
 * masks.
 */
export function litPinHead(id: string): string {
	const [dx, dy] = awayFrom(0, PIN_SHADOW);
	return (
		`<g opacity="0.5" filter="url(#pinShadow)">${circ(dx, dy, PIN_R, "sil")}</g>` +
		pinHead() +
		bevel(circ(0, 0, PIN_R, "sil"), id)
	);
}

/**
 * The light edges of the deep lines (and the numbers) cut into a piece of
 * artwork: the same lines again, moved down a little. Lay it over the
 * artwork. The fine lines are too shallow to show one.
 */
export const grooves = (art: string, rot = 0) =>
	`<g class="gl" transform="${lightTransform(GROOVE_OFFSET, rot)}">${grooveArt(art)}</g>`;

/**
 * The artwork that `grooves` draws, before it is moved: only the deep lines
 * (the thick and the middling ones, not the edges of the parts) and the
 * text, which are all that show of it.
 */
export function grooveArt(art: string): string {
	return art
		.replace(/ id="[^"]*"/g, "")
		.replace(/<(?:line|circle|path|polyline|rect)\b[^>]*\/>/g, (el) =>
			/ class="[kn](?: dash)?"/.test(el) ? el : "",
		);
}

/**
 * Transform of something the light gives a turning part (its shadow, the
 * light edges of its grooves): moved by `offset` however the part is turned
 * by `rot`, since the light stays put.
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

/** Stylesheet rules shared by both finishes, for the given stroke widths. */
function strokes(ink: string, w: number): string {
	const n = (x: number) => Math.round(x * 100) / 100;
	return (
		`.t{fill:none;stroke:${ink};stroke-width:${n(0.32 * w)}}.n{fill:none;stroke:${ink};stroke-width:${n(0.6 * w)}}` +
		`.k{fill:none;stroke:${ink};stroke-width:${n(1.1 * w)}}.dash{stroke-dasharray:3 2}.dot{fill:${ink};stroke:none}` +
		`.rf{stroke:none;fill-rule:evenodd}` +
		`.m-ring,.m-throne{fill-rule:evenodd}`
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
		`${fills}{fill:#fff}` +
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
		// Engraved in the metal: no white ground behind the numbers.
		".halo{stroke:none}" +
		`.re{fill:none;stroke:${EDGE};stroke-width:.8;fill-rule:evenodd}` +
		`.rb,.k[class*="m-"],.n[class*="m-"],.edge{stroke:${EDGE}}.rb{stroke-width:.6}` +
		`.sil{fill:${DARK};stroke:none;fill-rule:evenodd}` +
		".shade,.gl,.bevel{pointer-events:none}" +
		// The light edges of the grooves: the deep lines and the numbers.
		`.gl .k{stroke:${STRUCK};stroke-opacity:.45;stroke-width:.65}` +
		`.gl .n{stroke:${STRUCK};stroke-opacity:.4;stroke-width:.4}` +
		`.gl text{fill:${STRUCK};fill-opacity:.3}`
	);
}
