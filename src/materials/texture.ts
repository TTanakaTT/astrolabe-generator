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

/**
 * Puts the image at `url` (a file's address, a data URL, or an object URL for
 * a file the user picked) on every metal surface.
 */
export function applyTexture(
	url: string,
	root: HTMLElement = document.documentElement,
): void {
	root.style.setProperty("--texture", cssUrl(url));
}
