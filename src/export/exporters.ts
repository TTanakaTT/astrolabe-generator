import { round2 as n } from "../astro/math";
import {
	exportSizeMm,
	type Part,
	partScene,
	type Rotation,
	type Scene,
	serializeScene,
	viewParts,
} from "../drawing/scene";
import { scopeIds } from "../drawing/svg";
import { materialImages } from "../materials/parts";
import type { AstrolabeState } from "../state/types";

const PNG_DPI = 300;
const PNG_MAX_PX = 7000;

/** The metals a saved drawing carries within itself, when it is coloured. */
const materialsFor = (scene: Scene) =>
	scene.finish === "color" ? materialImages() : undefined;

function download(blob: Blob, name: string): void {
	const a = document.createElement("a");
	a.href = URL.createObjectURL(blob);
	a.download = name;
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

function fileBase(st: AstrolabeState, part: Part): string {
	return `astrolabe_${part}_${st.lat >= 0 ? "N" : "S"}${Math.abs(st.lat).toFixed(2)}`;
}

/** SVG of one part at its physical size. */
function partSvg(
	st: AstrolabeState,
	scene: Scene,
	part: Part,
	rot: Rotation,
	ariaLabel?: string,
): string {
	const size = exportSizeMm(st, scene.frame);
	return serializeScene(partScene(scene, part), rot, {
		size: [`${n(size.w)}mm`, `${n(size.h)}mm`],
		ariaLabel,
		materials: materialsFor(scene),
	});
}

/**
 * Save the current view as SVG sized in millimetres. With the rete taken off
 * the plate, the plate and the rete are saved as two files.
 */
export function saveSvg(
	st: AstrolabeState,
	scene: Scene,
	rot: Rotation,
	ariaLabel: string,
): void {
	for (const part of viewParts(st)) {
		const doc = `<?xml version="1.0" encoding="UTF-8"?>\n${partSvg(st, scene, part, rot, ariaLabel)}`;
		download(
			new Blob([doc], { type: "image/svg+xml" }),
			`${fileBase(st, part)}.svg`,
		);
	}
}

/** Save the current view as 300 dpi PNG, one file per part. */
export async function savePng(
	st: AstrolabeState,
	scene: Scene,
	rot: Rotation,
): Promise<void> {
	for (const part of viewParts(st)) await savePartPng(st, scene, part, rot);
}

/** Save one part as a 300 dpi PNG (capped at 7000 px on the long side). */
function savePartPng(
	st: AstrolabeState,
	scene: Scene,
	part: Part,
	rot: Rotation,
): Promise<void> {
	const size = exportSizeMm(st, scene.frame);
	let w = Math.round((size.w / 25.4) * PNG_DPI);
	let h = Math.round((size.h / 25.4) * PNG_DPI);
	const k = Math.min(1, PNG_MAX_PX / Math.max(w, h));
	w = Math.round(w * k);
	h = Math.round(h * k);

	const svg = serializeScene(partScene(scene, part), rot, {
		size: [String(w), String(h)],
		background: true,
		materials: materialsFor(scene),
	});
	const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));

	return new Promise((resolve, reject) => {
		const img = new Image();
		img.onload = () => {
			URL.revokeObjectURL(url);
			const canvas = document.createElement("canvas");
			canvas.width = w;
			canvas.height = h;
			const ctx = canvas.getContext("2d");
			if (!ctx) {
				reject(new Error("Canvas 2D context unavailable"));
				return;
			}
			ctx.fillStyle = "#fff";
			ctx.fillRect(0, 0, w, h);
			ctx.drawImage(img, 0, 0, w, h);
			canvas.toBlob((blob) => {
				if (!blob) {
					reject(new Error("PNG encoding failed"));
					return;
				}
				download(blob, `${fileBase(st, part)}.png`);
				resolve();
			}, "image/png");
		};
		img.onerror = () => {
			URL.revokeObjectURL(url);
			reject(new Error("SVG could not be rasterised"));
		};
		img.src = url;
	});
}

const PRINT_SHEET_ID = "print-sheet";

/**
 * Lay out the drawing for printing at its physical size, one part per page.
 * The pages are built from the same SVG as the saved files; the screen layout
 * is hidden while printing.
 */
export function buildPrintSheet(
	st: AstrolabeState,
	scene: Scene,
	rot: Rotation,
): void {
	removePrintSheet();
	const sheet = document.createElement("div");
	sheet.id = PRINT_SHEET_ID;
	for (const part of viewParts(st)) {
		const page = document.createElement("div");
		page.className = "print-page";
		// The drawing on screen stays in the document, so the ids are made unique.
		const svg = scopeIds(partSvg(st, scene, part, rot), `print-${part}-`);
		const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
		page.append(document.importNode(doc.documentElement, true));
		sheet.append(page);
	}
	document.body.append(sheet);
}

export function removePrintSheet(): void {
	document.getElementById(PRINT_SHEET_ID)?.remove();
}
