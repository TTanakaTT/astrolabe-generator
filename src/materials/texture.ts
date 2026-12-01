import defaultTexture from "./texture.svg";

/**
 * Every metal surface of the interface — the plates, their tabs, the keys,
 * switches and faders — is cut from one texture: a single image file, tiled.
 * Each surface lays its own light and shade over it in CSS, so any picture
 * of metal can take the default's place, whether a file from the user or
 * one made for the instrument. The image is shown `--texture-size` wide.
 */
export { defaultTexture };

/** A CSS `url()` value for an address, quoted so that nothing in it breaks out. */
export function cssUrl(url: string): string {
	const quoted = url.replace(/["\\\n\r\f]/g, (c) =>
		c === '"' || c === "\\" ? `\\${c}` : `\\${c.charCodeAt(0).toString(16)} `,
	);
	return `url("${quoted}")`;
}

/** Whether an address holds an SVG image. */
export function isSvg(url: string): boolean {
	return /^data:image\/svg\+xml[,;]/i.test(url) || /\.svg(?:[?#]|$)/i.test(url);
}

/**
 * Draws an SVG image once into a bitmap, at up to `maxScale` times its size
 * for sharp screens, and gives the bitmap's address. Browsers otherwise work
 * out the SVG's noise filters again whenever a surface cut from it is
 * painted, which makes moving plates stutter.
 */
export async function rasterize(url: string, maxScale = 2): Promise<string> {
	const img = new Image();
	img.src = url;
	await img.decode();
	const scale = Math.min(Math.max(window.devicePixelRatio || 1, 1), maxScale);
	const canvas = document.createElement("canvas");
	canvas.width = Math.round(img.naturalWidth * scale);
	canvas.height = Math.round(img.naturalHeight * scale);
	const ctx = canvas.getContext("2d");
	if (!ctx) return url;
	ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
	const blob = await new Promise<Blob | null>((done) =>
		canvas.toBlob(done, "image/jpeg", 0.92),
	);
	return blob ? URL.createObjectURL(blob) : url;
}

/** What putting a texture on the surfaces needs from the page. */
export interface TextureHost {
	/** Sets the CSS value of the texture. */
	set: (css: string) => void;
	/** Draws an SVG into a bitmap and gives the bitmap's address. */
	rasterize: (url: string) => Promise<string>;
	/** Lets go of a bitmap made by `rasterize`. */
	revoke: (url: string) => void;
}

/**
 * Makes the function that puts an image on every metal surface. An SVG is
 * first drawn into a bitmap; until then the surfaces keep what they had. Only
 * the latest image asked for is shown, however long an earlier one takes to
 * draw, and each bitmap is let go once it is no longer shown.
 */
export function textureApplier(host: TextureHost) {
	let latest = 0;
	let shownBitmap: string | null = null;
	return async (url: string): Promise<void> => {
		const call = ++latest;
		let shown = url;
		if (isSvg(url)) {
			try {
				shown = await host.rasterize(url);
			} catch {
				// Shown as it is, slower but whole.
			}
		}
		const bitmap = shown === url ? null : shown;
		if (call !== latest) {
			if (bitmap) host.revoke(bitmap);
			return;
		}
		if (shownBitmap) host.revoke(shownBitmap);
		shownBitmap = bitmap;
		host.set(cssUrl(shown));
	};
}

let pageApplier: ((url: string) => Promise<void>) | null = null;

/**
 * Puts the image at `url` (a file's address, a data URL, or an object URL for
 * a file the user picked) on every metal surface of the page.
 */
export function applyTexture(url: string): Promise<void> {
	pageApplier ??= textureApplier({
		set: (css) => document.documentElement.style.setProperty("--texture", css),
		rasterize,
		revoke: (bitmap) => URL.revokeObjectURL(bitmap),
	});
	return pageApplier(url);
}
