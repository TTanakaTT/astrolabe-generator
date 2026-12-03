import { useEffect, useState } from "react";
import { MATERIALS, type MaterialImages } from "../drawing/finish";
import { PART_BITMAPS } from "../materials/parts";

let screenImages: Promise<MaterialImages> | null = null;

/**
 * The bitmaps of the metals, fetched and decoded once. The browser decodes
 * them away from the page, so nothing waits on them but the drawing.
 */
function loadScreenImages(): Promise<MaterialImages> {
	screenImages ??= Promise.all(
		MATERIALS.map(async (m) => {
			const img = new Image();
			img.src = PART_BITMAPS[m];
			// Shown all the same if it cannot be decoded ahead.
			await img.decode().catch(() => {});
		}),
	).then(() => PART_BITMAPS);
	return screenImages;
}

/**
 * The images of the metals for the drawing on screen, loaded the first time
 * they are wanted; null while they are loading or when `wanted` is false.
 */
export function useMaterialImages(wanted: boolean): MaterialImages | null {
	const [images, setImages] = useState<MaterialImages | null>(null);
	useEffect(() => {
		if (!wanted || images) return;
		let live = true;
		void loadScreenImages().then((i) => {
			if (live) setImages(i);
		});
		return () => {
			live = false;
		};
	}, [wanted, images]);
	return wanted ? images : null;
}
