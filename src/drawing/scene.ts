import type { ChartText } from "../i18n/chart";
import type { AstrolabeState } from "../state/types";
import { type ArmArt, alidadeSvg, backSvg } from "./back";
import { ROUT } from "./constants";
import { type Box, frameBox, reteBox } from "./dims";
import {
	groundShadow,
	type MaterialImages,
	materialDefs,
	SHADOW_OFFSET,
	shadingDefs,
} from "./finish";
import { createGeometry } from "./geometry";
import { limbSvg } from "./limb";
import { plateSvg } from "./plate";
import { reteSvg } from "./rete";
import { ruleSvg } from "./rule";
import { svgStyle } from "./style";
import { esc, rotate } from "./svg";
import { throneSvg } from "./throne";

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

export function buildScene(st: AstrolabeState, chartText: ChartText): Scene {
	const g = createGeometry(st, chartText);
	const color = st.finish === "color";
	const scene: Scene = {
		style: svgStyle(st),
		defs: color ? shadingDefs() : "",
		finish: st.finish,
		frame: frameBox(st.throne),
		reteFrame: reteBox(g.dims.reach),
		base: color ? groundShadow() : "",
		rete: null,
		reteShadow: null,
		armId: st.view === "back" ? "alidade" : "rule",
		arm: null,
		armShadow: null,
	};
	const setArm = (a: ArmArt) => {
		scene.arm = a.art;
		if (color) scene.armShadow = a.silhouette;
	};

	if (st.throne) scene.base += throneSvg(color);
	if (st.view === "back") {
		scene.base += backSvg(g);
		setArm(alidadeSvg(st.alidadeShape));
	} else {
		scene.base += limbSvg(g);
		const plate = plateSvg(g);
		scene.defs += plate.defs;
		scene.base += plate.svg;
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
				defs: scene.finish === "color" ? shadingDefs() : "",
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
	if (scene.reteShadow !== null)
		body += castShadow(scene.reteShadow, SHADOW_OFFSET.rete, rot.rete);
	if (scene.rete !== null)
		body += `<g id="rete" transform="${rotate(rot.rete)}">${scene.rete}</g>`;
	if (scene.armShadow !== null)
		body += castShadow(scene.armShadow, SHADOW_OFFSET.arm, rot.arm);
	if (scene.arm !== null)
		body += `<g id="${scene.armId}" transform="${rotate(rot.arm)}">${scene.arm}</g>`;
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
 * The shadow cast by a turning part: its outline, turned with it, blurred
 * and moved away from the light, which stays put however the part turns.
 */
export function castShadow(
	silhouette: string,
	offset: readonly [number, number],
	rot: number,
): string {
	return `<g opacity="0.45" filter="url(#castShadow)"><g transform="${shadowTransform(offset, rot)}">${silhouette}</g></g>`;
}

/** Transform of a shadow cast by a part turned by `rot`. */
export const shadowTransform = (
	offset: readonly [number, number],
	rot: number,
) => `translate(${offset[0]} ${offset[1]}) ${rotate(rot)}`;

/** Physical export size in millimetres for the configured outer diameter. */
export function exportSizeMm(st: AstrolabeState): { w: number; h: number } {
	const k = st.diameter / (2 * ROUT); // millimetres per SVG unit
	const f = frameBox(st.throne);
	return { w: f.w * k, h: f.h * k };
}
