/**
 * Procedural textures of old, worked metal, drawn as SVG so that they stay
 * sharp at any pixel density. A texture is one square tile that repeats
 * without a seam: the noise is stitched across the tile's edges and every
 * scratch that runs off one edge comes back in at the opposite one.
 *
 * It makes the texture files in this folder (see scripts/texture/make.mjs):
 * the default one, which every metal surface of the interface is cut from,
 * and the older metals of the instrument's parts (see metals.ts). The app
 * reads the files like any other image, so any picture can take a file's
 * place.
 */

export interface AgedMetalOptions {
	/** What the image shows, in words, for those who cannot see it. */
	title?: string;
	/** Picks one of many variants of the same metal. */
	seed?: number;
	/** Width and height of the tile, in CSS pixels. */
	size?: number;
	/** The colour of the bare metal, as #rrggbb. */
	base?: string;
	/** Colour of the light caught by the raised parts and the sheen. */
	highlight?: string;
	/** Colour of the hollows and the grain. */
	shade?: string;
	/** Colour of the tarnish in the low-lying patches, as #rrggbb. */
	tarnish?: string;
	/** How many scratches cross the tile. */
	scratches?: number;
	/**
	 * Size of the scratches, as a fraction of the default: smaller ones are
	 * shorter and finer.
	 */
	scratchScale?: number;
	/** Strength of the tarnish, from 0 (bright) to 1 (heavily tarnished). */
	wear?: number;
	/** Colour of the verdigris, as #rrggbb. */
	verdigris?: string;
	/** How much verdigris has crept into the hollows, from 0 (none) to 1. */
	corrosion?: number;
	/**
	 * Strength of the marks left by the file that shaped a cut part, running
	 * up and down the tile, from 0 (none) to 1.
	 */
	filing?: number;
	/** Dark grime of handling in broad patches, from 0 (none) to 1. */
	grime?: number;
}

const DEFAULTS: Required<AgedMetalOptions> = {
	title: "Aged metal",
	seed: 1,
	size: 1200,
	base: "#d4a645",
	highlight: "#fff4cc",
	shade: "#5a3608",
	tarnish: "#43290a",
	scratches: 20,
	scratchScale: 1,
	wear: 0.45,
	verdigris: "#5c8a6a",
	corrosion: 0,
	filing: 0,
	grime: 0,
};

/** A small, fast generator of repeatable pseudo-random numbers in [0, 1). */
export function random(seed: number): () => number {
	let a = seed >>> 0 || 0x9e3779b9;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const f = (n: number) => String(Math.round(n * 100) / 100);

/** A line a little bent, from (x0, y0) to (x1, y1) by way of (cx, cy). */
interface Scratch {
	x0: number;
	y0: number;
	cx: number;
	cy: number;
	x1: number;
	y1: number;
	width: number;
	/** Light: a burnished line catching the light; otherwise a dark groove. */
	light: boolean;
	opacity: number;
}

/**
 * Scratches of years of handling, faint and running every way: the metal was
 * finished by hand, with no grain for them to follow.
 */
export function scratches(
	count: number,
	size: number,
	next: () => number,
	scale = 1,
): Scratch[] {
	const out: Scratch[] = [];
	for (let i = 0; i < count; i++) {
		const angle = next() * Math.PI;
		const length = size * (0.03 + next() ** 2 * 0.25) * scale;
		const x0 = next() * size;
		const y0 = next() * size;
		const dx = Math.cos(angle) * length;
		const dy = Math.sin(angle) * length;
		const bend = (next() - 0.5) * length * 0.12;
		out.push({
			x0,
			y0,
			x1: x0 + dx,
			y1: y0 + dy,
			cx: x0 + dx / 2 - Math.sin(angle) * bend,
			cy: y0 + dy / 2 + Math.cos(angle) * bend,
			width: (0.35 + next() * 0.8) * Math.min(1, Math.sqrt(scale) * 1.2),
			// Burnished lines catching the light; dark ones read as dirt.
			light: true,
			opacity: 0.08 + next() * 0.12,
		});
	}
	return out;
}

/**
 * The shifts, by whole tiles, at which a scratch must be drawn again so that
 * the part running off the tile comes back in at the opposite edge.
 */
export function wrapShifts(s: Scratch, size: number): [number, number][] {
	const xs = [s.x0, s.cx, s.x1];
	const ys = [s.y0, s.cy, s.y1];
	const span = (vs: number[]) => {
		const lo = Math.min(...vs);
		const hi = Math.max(...vs);
		const shifts = [0];
		if (lo < 0) shifts.push(size);
		if (hi > size) shifts.push(-size);
		return shifts;
	};
	const shifts: [number, number][] = [];
	for (const dx of span(xs)) for (const dy of span(ys)) shifts.push([dx, dy]);
	return shifts;
}

const escapeText = (text: string) =>
	text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const rgb = (hex: string) => {
	const n = Number.parseInt(hex.slice(1), 16);
	return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => c / 255);
};

/**
 * A colour matrix that paints a flat colour, with the alpha read from the
 * noise's red channel: alpha = gain × red + offset.
 */
const tint = (hex: string, gain: number, offset: number) => {
	const [r, g, b] = rgb(hex);
	return `0 0 0 0 ${f(r)} 0 0 0 0 ${f(g)} 0 0 0 0 ${f(b)} ${f(gain)} 0 0 0 ${f(offset)}`;
};

/** The SVG markup of one tile of aged metal. */
export function agedMetalSvg(options: AgedMetalOptions = {}): string {
	const o = { ...DEFAULTS, ...options };
	const s = o.size;
	const next = random(o.seed);
	const seed = () => Math.floor(next() * 1000);
	const w = Math.max(0, Math.min(1, o.wear));

	// Every filter covers exactly one tile, so that stitching makes it repeat.
	const filter = (id: string, body: string) =>
		`<filter id="${id}" x="0" y="0" width="${s}" height="${s}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">${body}</filter>`;
	const noise = (fx: number, fy: number, octaves: number) =>
		`<feTurbulence type="fractalNoise" baseFrequency="${fx} ${fy}" numOctaves="${octaves}" seed="${seed()}" stitchTiles="stitch"/>`;
	const paint = (hex: string, gain: number, offset: number) =>
		`<feColorMatrix type="matrix" values="${tint(hex, gain, offset)}"/>`;

	const defs = [
		// The shallow dents of the hammer that planished the plate by hand:
		// some hollows in shade, some rises catching the light.
		filter("dents-dark", noise(0.07, 0.07, 2) + paint(o.shade, 2, -1.02)),
		filter("dents-light", noise(0.06, 0.06, 2) + paint(o.highlight, 2, -1.02)),
		// The fine grain of cast metal.
		filter("grain", noise(0.9, 0.9, 1) + paint(o.shade, 3, -1.5)),
		// Tarnish gathered in broad, uneven patches.
		filter(
			"tarnish",
			noise(0.002, 0.0025, 5) +
				paint(o.tarnish, 1.6 + w * 0.8, -0.86 + w * 0.12),
		),
		// A cloudy sheen over the whole plate.
		filter("cloud", noise(0.004, 0.004, 3) + paint(o.highlight, 1.6, -0.7)),
		// Pits and specks of corrosion.
		filter("pits", noise(0.35, 0.35, 2) + paint(o.tarnish, 16, -11.6)),
	];
	const layer = (id: string, opacity: number) =>
		`<rect width="${s}" height="${s}" filter="url(#${id})" opacity="${f(opacity)}"/>`;
	const extra: string[] = [];
	// The older metals only, so that the default texture stays as it was.
	if (o.grime > 0) {
		defs.push(
			filter("grime", noise(0.006, 0.005, 4) + paint(o.shade, 2.4, -1.1)),
		);
		extra.push(layer("grime", o.grime * 0.8));
	}
	if (o.corrosion > 0) {
		defs.push(
			filter("verdigris", noise(0.02, 0.022, 4) + paint(o.verdigris, 7, -4.5)),
		);
		extra.push(layer("verdigris", o.corrosion * 0.85));
	}
	if (o.filing > 0) {
		defs.push(
			filter("filing-dark", noise(0.55, 0.004, 2) + paint(o.shade, 3, -1.45)),
			filter(
				"filing-light",
				noise(0.7, 0.005, 2) + paint(o.highlight, 3, -1.5),
			),
		);
		extra.push(
			layer("filing-dark", o.filing * 0.45),
			layer("filing-light", o.filing * 0.35),
		);
	}

	const layers = [
		`<rect width="${s}" height="${s}" fill="${o.base}"/>`,
		`<rect width="${s}" height="${s}" filter="url(#cloud)" opacity="0.45"/>`,
		`<rect width="${s}" height="${s}" filter="url(#dents-dark)" opacity="0.07"/>`,
		`<rect width="${s}" height="${s}" filter="url(#dents-light)" opacity="0.1"/>`,
		`<rect width="${s}" height="${s}" filter="url(#grain)" opacity="0.18"/>`,
		`<rect width="${s}" height="${s}" filter="url(#tarnish)" opacity="${f(0.25 + w * 0.6)}"/>`,
		`<rect width="${s}" height="${s}" filter="url(#pits)" opacity="${f(0.2 + w * 0.4)}"/>`,
		...extra,
	];

	const lines = scratches(o.scratches, s, next, o.scratchScale).flatMap((sc) =>
		wrapShifts(sc, s).map(([dx, dy]) => {
			const d = `M${f(sc.x0 + dx)} ${f(sc.y0 + dy)}Q${f(sc.cx + dx)} ${f(sc.cy + dy)} ${f(sc.x1 + dx)} ${f(sc.y1 + dy)}`;
			const color = sc.light ? o.highlight : o.shade;
			return `<path d="${d}" stroke="${color}" stroke-width="${f(sc.width)}" stroke-opacity="${f(sc.opacity)}"/>`;
		}),
	);

	return [
		`<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">`,
		`<title>${escapeText(o.title)}</title>`,
		`<defs>${defs.join("")}</defs>`,
		...layers,
		`<g fill="none" stroke-linecap="round">${lines.join("")}</g>`,
		"</svg>",
	].join("");
}
