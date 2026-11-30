import type { ChartText } from "../i18n/chart";
import type { AstrolabeState, SunPosition } from "../state/types";
import { alidadeSvg, backSvg } from "./back";
import { ROUT } from "./constants";
import { type Box, frameBox, reteBox } from "./dims";
import { createGeometry } from "./geometry";
import { limbSvg } from "./limb";
import { plateSvg } from "./plate";
import { type ReteStar, reteSvg } from "./rete";
import { ruleSvg } from "./rule";
import { starLabelsSvg } from "./starLabels";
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
	/** Frame of the drawing around the instrument. */
	frame: Box;
	/** Frame around the rete when it is taken off the plate. */
	reteFrame: Box;
	/** Radius of the plate, within which star names are kept. */
	plateRadius: number;
	/** Fixed artwork underneath the rete. */
	base: string;
	/** Rete artwork at sidereal time 0, or null when not shown. */
	rete: string | null;
	/** Stars whose names are laid out in screen space (upright labels), or null. */
	uprightStars: readonly ReteStar[] | null;
	/** Which arm `arm` is. */
	armId: ArmId;
	/** Rule or alidade artwork drawn unrotated, or null when not shown. */
	arm: string | null;
}

export interface Rotation {
	rete: number;
	/** Rotation of the rule or the alidade. */
	arm: number;
}

export function buildScene(
	st: AstrolabeState,
	chartText: ChartText,
	sun: SunPosition | null,
): Scene {
	const g = createGeometry(st, chartText, sun);
	const scene: Scene = {
		style: svgStyle(st),
		defs: "",
		frame: frameBox(st.throne),
		reteFrame: reteBox(g.dims.reach),
		plateRadius: g.R,
		base: "",
		rete: null,
		uprightStars: null,
		armId: st.view === "back" ? "alidade" : "rule",
		arm: null,
	};

	const addRete = () => {
		const rete = reteSvg(g);
		scene.rete = rete.body;
		if (st.starNames && st.starUpright) scene.uprightStars = rete.stars;
	};

	if (st.view === "back") {
		if (st.throne) scene.base += throneSvg();
		scene.base += backSvg(g);
		scene.arm = alidadeSvg(st.alidadeShape);
	} else {
		if (st.throne) scene.base += throneSvg();
		scene.base += limbSvg(g);
		const plate = plateSvg(g);
		scene.defs += plate.defs;
		scene.base += plate.svg;
		addRete();
		if (st.rule) scene.arm = ruleSvg(st, g.dims.reach, st.ruleDec ? g : null);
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
			return { ...scene, rete: null, uprightStars: null, arm: null };
		case "rete":
			return { ...scene, defs: "", base: "", arm: null };
	}
}

export interface SerializeOptions {
	/** Explicit width/height attributes, e.g. ["180mm", "200mm"]. */
	size?: [string, string];
	/** Paint a white background (needed for raster export). */
	background?: boolean;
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
		body += `<g id="rete" transform="${rotate(rot.rete)}">${scene.rete}</g>`;
	if (scene.uprightStars)
		body += `<g id="reteLabels">${starLabelsSvg(scene.uprightStars, rot.rete, scene.plateRadius)}</g>`;
	if (scene.arm !== null)
		body += `<g id="${scene.armId}" transform="${rotate(rot.arm)}">${scene.arm}</g>`;
	const label = opt.ariaLabel
		? ` role="img" aria-label="${esc(opt.ariaLabel)}"`
		: "";
	return (
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f.x} ${f.y} ${f.w} ${f.h}"${size}${label}>` +
		`<style>${scene.style}</style><defs>${scene.defs}</defs>${bg}${body}</svg>`
	);
}

/** Physical export size in millimetres for the configured outer diameter. */
export function exportSizeMm(st: AstrolabeState): { w: number; h: number } {
	const k = st.diameter / (2 * ROUT); // millimetres per SVG unit
	const f = frameBox(st.throne);
	return { w: f.w * k, h: f.h * k };
}
