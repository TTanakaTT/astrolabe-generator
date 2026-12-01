import { describe, expect, it } from "vitest";
import { agedMetalSvg, random, scratches, wrapShifts } from "./agedMetal";

describe("random", () => {
	it("repeats for the same seed and stays in [0, 1)", () => {
		const a = random(42);
		const b = random(42);
		for (let i = 0; i < 1000; i++) {
			const x = a();
			expect(x).toBe(b());
			expect(x).toBeGreaterThanOrEqual(0);
			expect(x).toBeLessThan(1);
		}
	});

	it("differs between seeds", () => {
		expect(random(1)()).not.toBe(random(2)());
	});
});

describe("wrapShifts", () => {
	const line = (x0: number, y0: number, x1: number, y1: number) => ({
		x0,
		y0,
		cx: (x0 + x1) / 2,
		cy: (y0 + y1) / 2,
		x1,
		y1,
		width: 1,
		light: false,
		opacity: 0.2,
	});

	it("draws a scratch inside the tile once", () => {
		expect(wrapShifts(line(10, 10, 90, 20), 100)).toEqual([[0, 0]]);
	});

	it("brings a scratch off the right edge back in at the left", () => {
		expect(wrapShifts(line(80, 50, 130, 55), 100)).toEqual([
			[0, 0],
			[-100, 0],
		]);
	});

	it("draws a scratch off a corner in all four tiles it touches", () => {
		const shifts = wrapShifts(line(-10, -10, 20, 20), 100);
		expect(shifts).toHaveLength(4);
		expect(shifts).toContainEqual([100, 100]);
	});
});

describe("scratches", () => {
	it("starts every scratch within the tile", () => {
		for (const s of scratches(200, 300, random(5))) {
			expect(s.x0).toBeGreaterThanOrEqual(0);
			expect(s.x0).toBeLessThan(300);
			expect(s.y0).toBeGreaterThanOrEqual(0);
			expect(s.y0).toBeLessThan(300);
		}
	});
});

describe("agedMetalSvg", () => {
	it("gives the same tile for the same options", () => {
		expect(agedMetalSvg({ seed: 9 })).toBe(agedMetalSvg({ seed: 9 }));
		expect(agedMetalSvg({ seed: 9 })).not.toBe(agedMetalSvg({ seed: 10 }));
	});

	it("is a square tile of the size asked for", () => {
		const svg = agedMetalSvg({ size: 256 });
		expect(svg).toMatch(/^<svg [^>]*width="256" height="256"/);
		expect(svg.endsWith("</svg>")).toBe(true);
	});

	it("stitches every noise so that the tile repeats without a seam", () => {
		const svg = agedMetalSvg();
		const noises = svg.match(/<feTurbulence [^>]*>/g) ?? [];
		expect(noises.length).toBeGreaterThan(0);
		for (const n of noises) expect(n).toContain('stitchTiles="stitch"');
	});

	it("keeps low noise frequencies rather than rounding them to nothing", () => {
		const svg = agedMetalSvg();
		for (const [, fx, fy] of svg.matchAll(/baseFrequency="([^ ]+) ([^"]+)"/g)) {
			expect(Number(fx)).toBeGreaterThan(0);
			expect(Number(fy)).toBeGreaterThan(0);
		}
	});

	it("draws the number of scratches asked for, at least once each", () => {
		const svg = agedMetalSvg({ scratches: 0 });
		expect(svg).not.toContain("<path");
		const count = (agedMetalSvg({ scratches: 30 }).match(/<path /g) ?? [])
			.length;
		expect(count).toBeGreaterThanOrEqual(30);
	});

	it("says in words what it shows", () => {
		expect(agedMetalSvg({ title: "Brass & <gold>" })).toContain(
			"<title>Brass &amp; &lt;gold&gt;</title>",
		);
	});
});

describe("older metals", () => {
	it("leaves the default tile as it was", () => {
		const plain = agedMetalSvg({ seed: 3 });
		expect(agedMetalSvg({ seed: 3, corrosion: 0, filing: 0, grime: 0 })).toBe(
			plain,
		);
		expect(plain).not.toMatch(/verdigris|filing|grime/);
	});

	it("adds verdigris, file marks and grime when asked", () => {
		const svg = agedMetalSvg({ corrosion: 0.5, filing: 0.5, grime: 0.5 });
		for (const id of ["verdigris", "filing-dark", "filing-light", "grime"])
			expect(svg).toContain(`filter="url(#${id})"`);
	});

	it("runs the file marks up and down the tile", () => {
		const svg = agedMetalSvg({ filing: 1 });
		const m = svg.match(
			/<filter id="filing-dark"[^>]*><feTurbulence [^>]*baseFrequency="([^ ]+) ([^"]+)"/,
		);
		expect(m).not.toBeNull();
		expect(Number(m?.[1])).toBeGreaterThan(Number(m?.[2]) * 10);
	});
});

describe("scratch size", () => {
	it("makes the scratches shorter and finer when scaled down", () => {
		const big = scratches(100, 1000, random(4));
		const fine = scratches(100, 1000, random(4), 0.1);
		const len = (s: (typeof big)[number]) =>
			Math.hypot(s.x1 - s.x0, s.y1 - s.y0);
		const max = (xs: number[]) => Math.max(...xs);
		expect(max(fine.map(len))).toBeLessThan(max(big.map(len)) * 0.11);
		expect(max(fine.map((s) => s.width))).toBeLessThan(
			max(big.map((s) => s.width)),
		);
	});
});
