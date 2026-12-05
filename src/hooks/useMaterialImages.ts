import { useCallback, useEffect, useState } from "react";
import type { MaterialImages } from "../drawing/finish";
import { PART_BITMAPS } from "../materials/parts";
import { metalLoader } from "./metalLoader";

/** Loads the image at `src`, decoded if it can be; rejects if it cannot be fetched or shown. */
function loadImage(src: string): Promise<HTMLImageElement> {
	return new Promise<HTMLImageElement>((resolve, reject) => {
		const img = new Image();
		img.onload = () =>
			img.naturalWidth > 0
				? resolve(img)
				: reject(new Error(`Empty image: ${src}`));
		img.onerror = () => reject(new Error(`Cannot load image: ${src}`));
		img.src = src;
	}).then(async (img) => {
		// It has loaded, so it can be shown even if it cannot be decoded ahead.
		await img.decode().catch(() => {});
		return img;
	});
}

/**
 * The bitmaps of the metals, fetched and decoded once. The browser decodes
 * them away from the page, so nothing waits on them but the drawing. Each is
 * tried a few times before the loading fails.
 */
const screenImages = metalLoader(PART_BITMAPS, {
	load: loadImage,
	delays: [600, 2000, 5000],
});

export interface MetalImages {
	/** The images, or null while they load, when they failed or when not wanted. */
	images: MaterialImages | null;
	/** They could not be loaded: the drawing is shown in black and white. */
	failed: boolean;
	/** Tries loading them again after a failure. */
	retry: () => void;
}

/**
 * The images of the metals for the drawing on screen, loaded the first time
 * they are wanted. Each is tried a few times; if one still fails, `failed`
 * is set until they are tried again, by `retry`, when the browser comes back
 * online, or when they are next wanted.
 */
export function useMaterialImages(wanted: boolean): MetalImages {
	const [images, setImages] = useState<MaterialImages | null>(null);
	const [failed, setFailed] = useState(false);
	// Forgetting the failure starts loading again.
	const tryAgain = useCallback(() => setFailed(false), []);

	useEffect(() => {
		if (!wanted || images || failed) return;
		let live = true;
		screenImages.load().then(
			(i) => {
				if (live) setImages(i);
			},
			() => {
				if (live) setFailed(true);
			},
		);
		return () => {
			live = false;
		};
	}, [wanted, images, failed]);

	// A failure is forgotten once the images are no longer wanted, and tried
	// again when the connection comes back.
	useEffect(() => {
		if (!failed) return;
		if (!wanted) {
			setFailed(false);
			return;
		}
		window.addEventListener("online", tryAgain);
		return () => window.removeEventListener("online", tryAgain);
	}, [failed, wanted, tryAgain]);

	return {
		images: wanted ? images : null,
		failed: wanted && failed,
		retry: tryAgain,
	};
}
