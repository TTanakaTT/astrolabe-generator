import { useCallback, useEffect, useState } from "react";
import { MATERIALS, type MaterialImages } from "../drawing/finish";
import { PART_BITMAPS } from "../materials/parts";
import { retry, retryUrl } from "./retry";

/** Waits before each new try at a metal's image, in milliseconds. */
const RETRY_DELAYS = [600, 2000, 5000] as const;

/**
 * The metals' images once they are in, kept so that the browser keeps them
 * ready to paint rather than dropping them and painting the parts without.
 */
const held: HTMLImageElement[] = [];

/** Loads the image at `src`; rejects if it cannot be fetched or shown. */
function loadImage(src: string): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const img = new Image();
		img.onload = () =>
			img.naturalWidth > 0
				? resolve(img)
				: reject(new Error(`Empty image: ${src}`));
		img.onerror = () => reject(new Error(`Cannot load image: ${src}`));
		img.src = src;
	});
}

/** One metal's image, tried again a few times; gives the address it came from. */
async function loadMetal(src: string): Promise<string> {
	let url = src;
	const img = await retry((n) => {
		url = retryUrl(src, n);
		return loadImage(url);
	}, RETRY_DELAYS);
	// It has loaded, so it can be shown even if it cannot be decoded ahead.
	await img.decode().catch(() => {});
	held.push(img);
	return url;
}

let screenImages: Promise<MaterialImages> | null = null;

/**
 * The bitmaps of the metals, fetched and decoded once. The browser decodes
 * them away from the page, so nothing waits on them but the drawing. Rejects
 * if any of them cannot be loaded, and is tried afresh when next asked.
 */
function loadScreenImages(): Promise<MaterialImages> {
	if (screenImages) return screenImages;
	const loading = Promise.all(
		MATERIALS.map(async (m) => [m, await loadMetal(PART_BITMAPS[m])] as const),
	).then((entries) => Object.fromEntries(entries) as MaterialImages);
	screenImages = loading;
	loading.catch(() => {
		if (screenImages === loading) screenImages = null;
	});
	return loading;
}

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
		loadScreenImages().then(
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
