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
 * Draws an SVG image once into a bitmap, at up to twice its size for sharp
 * screens, and gives the bitmap's address. Browsers otherwise work out the
 * SVG's noise filters again whenever a surface cut from it is painted, which
 * makes moving plates stutter.
 */
async function rasterize(url: string): Promise<string> {
	const img = new Image();
	img.src = url;
	await img.decode();
	const scale = Math.min(Math.max(window.devicePixelRatio || 1, 1), 2);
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

/**
 * Puts the image at `url` (a file's address, a data URL, or an object URL for
 * a file the user picked) on every metal surface. An SVG is first drawn into
 * a bitmap; until then the surfaces show the plain metal colour.
 */
export async function applyTexture(
	url: string,
	root: HTMLElement = document.documentElement,
): Promise<void> {
	let shown = url;
	if (isSvg(url)) {
		try {
			shown = await rasterize(url);
		} catch {
			// Shown as it is, slower but whole.
		}
	}
	root.style.setProperty("--texture", cssUrl(shown));
}
