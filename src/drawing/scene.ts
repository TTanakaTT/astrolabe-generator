import type { ChartText } from "../i18n/chart";
import { SCREENS } from "../state/sizes";
import type { AstrolabeState } from "../state/types";
import { type ArmArt, alidadeSvg, backSvg } from "./back";
import { ROUT } from "./constants";
import { type Box, frameBox, reteBox } from "./dims";
import {
	bevel,
	castShadow,
	grooves,
	groundShadow,
	litPinHead,
	type MaterialImages,
	materialDefs,
	pinHead,
	SHADOW_OFFSET,
	shadingDefs,
} from "./finish";
import { createGeometry } from "./geometry";
import { limbSvg } from "./limb";
import { plateSvg } from "./plate";
import { reteSvg } from "./rete";
import { ruleSvg } from "./rule";
import { svgStyle } from "./style";
import { circlePath, esc, rotate } from "./svg";
import { instrumentOutline, throneSvg } from "./throne";

/** The arm turning over the face: the rule on the front, the alidade on the back. */
export type ArmId = "rule" | "alidade";

/**
 * Everything needed to draw one view, split into a static part and the
 * rotating parts (rete and the rule or alidade). Rotation is applied
 * separately so that dragging only has to update a transform.
 */
export interface Scene {
	style: string;
	defs: string;
	/** Black and white line art, or the coloured instrument. */
	finish: AstrolabeState["finish"];
	/** Frame of the drawing around the instrument. */
	frame: Box;
	/** Frame around the rete when it is taken off the plate. */
	reteFrame: Box;
	/** Fixed artwork underneath the rete. */
	base: string;
	/** Rete artwork at sidereal time 0, or null when not shown. */
	rete: string | null;
	/**
	 * Outline of the rete's metal, for the shadow it casts (colour only), or
	 * null.
	 */
	reteShadow: string | null;
	/** Which arm `arm` is. */
	armId: ArmId;
	/** Rule or alidade artwork drawn unrotated, or null when not shown. */
	arm: string | null;
	/** Outline of the arm, for the shadow it casts (colour only), or null. */
	armShadow: string | null;
}

export interface Rotation {
	rete: number;
	/** Rotation of the rule or the alidade. */
	arm: number;
}

/** How a scene is drawn beyond the settings. */
export interface SceneOptions {
	/**
	 * Size of the ring on the throne, as a fraction of its full size: a big
	 * ring looks right on a small screen but too big on a large one.
	 */
	ring?: number;
}

export function buildScene(
	st: AstrolabeState,
	chartText: ChartText,
	{ ring = 1 }: SceneOptions = {},
): Scene {
	const g = createGeometry(st, chartText);
	const color = st.finish === "color";
	const scene: Scene = {
		style: svgStyle(st),
		defs: color ? shadingDefs(frameBox(st.throne, ring)) : "",
		finish: st.finish,
		frame: frameBox(st.throne, ring),
		reteFrame: reteBox(g.dims.reach),
		base: color ? groundShadow(instrumentOutline(st.throne, ring)) : "",
		rete: null,
		reteShadow: null,
		armId: st.view === "back" ? "alidade" : "rule",
		arm: null,
		armShadow: null,
	};
	// In colour the deep lines of each fixed part catch the light below them.
	const addFixed = (art: string) => {
		scene.base += color ? art + grooves(art) : art;
	};
	// The arm lies on top, held by the pin through the centre; in colour the
	// pin's head is drawn with the light on the arm (see `turningPart`).
	const setArm = (a: ArmArt) => {
		scene.arm = color ? a.art : a.art + pinHead();
		if (color) scene.armShadow = a.silhouette;
	};

	// The bevel round the mater's edge, over its engraving.
	const materBevel = () => {
		if (color)
			scene.base += bevel(
				`<path class="sil" d="${circlePath(0, 0, ROUT)}"/>`,
				"bv-mater",
			);
	};

	if (st.throne)
		addFixed(
			throneSvg(
				color
					? {
							bevel: (sil, id) => bevel(sil, id),
							shackleShadow: (sil) => castShadow(sil, SHADOW_OFFSET.ring, 0),
						}
					: undefined,
				ring,
			),
		);
	if (st.view === "back") {
		addFixed(backSvg(g));
		materBevel();
		setArm(alidadeSvg(st.alidadeShape));
	} else {
		addFixed(limbSvg(g));
		materBevel();
		const plate = plateSvg(g);
		scene.defs += plate.defs;
		addFixed(plate.svg);
		const rete = reteSvg(g);
		scene.rete = rete.body;
		if (color) scene.reteShadow = rete.silhouette;
		if (st.rule) setArm(ruleSvg(st, g.dims.reach, st.ruleDec ? g : null));
	}
	return scene;
}

/** A drawing saved or printed on its own. */
export type Part = "front" | "plate" | "rete" | "back";

/**
 * The drawings that make up the current view: the back, the assembled front,
 * or the plate and the rete apart.
 */
export function viewParts(st: AstrolabeState): Part[] {
	if (st.view === "back") return ["back"];
	return st.separated ? ["plate", "rete"] : ["front"];
}

/** The pieces of a scene that belong to one part. */
export function partScene(scene: Scene, part: Part): Scene {
	switch (part) {
		case "back":
		case "front":
			return scene;
		case "plate":
			return {
				...scene,
				rete: null,
				reteShadow: null,
				arm: null,
				armShadow: null,
			};
		case "rete":
			return {
				...scene,
				defs: scene.finish === "color" ? shadingDefs(scene.reteFrame) : "",
				base: "",
				arm: null,
				armShadow: null,
			};
	}
}

export interface SerializeOptions {
	/** Explicit width/height attributes, e.g. ["180mm", "200mm"]. */
	size?: [string, string];
	/** Paint a white background (needed for raster export). */
	background?: boolean;
	/** Images of the metals, for a coloured scene. */
	materials?: MaterialImages;
	ariaLabel?: string;
}

/** Serialize a scene into a standalone SVG document string. */
export function serializeScene(
	scene: Scene,
	rot: Rotation,
	opt: SerializeOptions = {},
): string {
	const size = opt.size
		? ` width="${opt.size[0]}" height="${opt.size[1]}"`
		: "";
	const f = scene.frame;
	const bg = opt.background
		? `<rect x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" fill="#fff"/>`
		: "";
	let body = scene.base;
	if (scene.rete !== null)
		body += turningPart(
			"rete",
			scene.rete,
			scene.reteShadow,
			SHADOW_OFFSET.rete,
			rot.rete,
		);
	if (scene.arm !== null)
		body += turningPart(
			scene.armId,
			scene.arm,
			scene.armShadow,
			SHADOW_OFFSET.arm,
			rot.arm,
			true,
		);
	const defs =
		scene.defs +
		(scene.finish === "color" && opt.materials
			? materialDefs(opt.materials)
			: "");
	const label = opt.ariaLabel
		? ` role="img" aria-label="${esc(opt.ariaLabel)}"`
		: "";
	return (
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f.x} ${f.y} ${f.w} ${f.h}"${size}${label}>` +
		`<style>${scene.style}</style><defs>${defs}</defs>${bg}${body}</svg>`
	);
}

/**
 * A part turned by `rot`. In colour (when it has an outline, `silhouette`)
 * it casts its shadow `offset` away from the light, its edges are bevelled,
 * and its deep lines catch the light below them; the light stays put
 * however the part turns. The arm, `pin`, carries the head of the pin.
 */
function turningPart(
	id: string,
	art: string,
	silhouette: string | null,
	offset: readonly [number, number],
	rot: number,
	pin = false,
): string {
	if (silhouette === null)
		return `<g id="${id}" transform="${rotate(rot)}">${art}</g>`;
	return (
		castShadow(silhouette, offset, rot) +
		`<g id="${id}" transform="${rotate(rot)}">${art}${bevel(silhouette, `bv-${id}`, rot)}</g>` +
		(pin ? litPinHead(`pin-${id}`) : "") +
		grooves(art, rot)
	);
}

/**
 * Size in pixels of the saved image of a drawing in the frame `f`: as large
 * as fits on the screen its resolution is named after.
 */
export function exportSizePx(
	st: Pick<AstrolabeState, "resolution">,
	f: Box,
): { w: number; h: number } {
	const screen = SCREENS[st.resolution];
	const k = Math.min(screen.w / f.w, screen.h / f.h);
	return { w: Math.round(f.w * k), h: Math.round(f.h * k) };
}

/** Outer diameter of the drawing on paper, in millimetres; fits A4 and Letter. */
export const PRINT_DIAMETER_MM = 180;

/** Size in millimetres of a drawing in the frame `f` on paper. */
export function printSizeMm(f: Box): { w: number; h: number } {
	const k = PRINT_DIAMETER_MM / (2 * ROUT); // millimetres per SVG unit
	return { w: f.w * k, h: f.h * k };
}
