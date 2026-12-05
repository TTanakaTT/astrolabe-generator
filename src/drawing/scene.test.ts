import { describe, expect, it } from "vitest";
import { DEFAULT_STATE } from "../state/defaults";
import { RESOLUTIONS, SCREENS } from "../state/sizes";
import type { AstrolabeState, View } from "../state/types";
import { frameBox } from "./dims";
import {
	bevel,
	bevelShift,
	grooveArt,
	MATERIALS,
	type MaterialImages,
	materialDefs,
} from "./finish";
import {
	buildScene,
	exportSizePx,
	partScene,
	printSizeMm,
	serializeScene,
	viewParts,
} from "./scene";

const VIEWS: View[] = ["front", "back"];
// Black and white unless a test says otherwise.
const st: AstrolabeState = {
	...DEFAULT_STATE,
	dt: "2026-06-21T12:00",
	finish: "mono",
};
const scene = (s: AstrolabeState) => buildScene(s);

describe("buildScene", () => {
	// Northern, southern, equatorial and near-polar plates.
	it.each([35.68, -33.87, 0, 80])(
		"draws every view at latitude %s without invalid numbers",
		(lat) => {
			for (const view of VIEWS) {
				const sc = scene({ ...st, lat, view });
				const svg = [sc.defs, sc.base, sc.rete ?? "", sc.arm ?? ""].join("");
				const color = scene({ ...st, lat, view, finish: "color" });
				expect(color.reteShadow ?? "").not.toMatch(/NaN|Infinity/);
				expect(svg.length).toBeGreaterThan(0);
				expect(svg).not.toMatch(/NaN|Infinity|undefined/);
			}
		},
	);
});

describe("rule", () => {
	it("carries a declination scale from the plate's edge towards the pole", () => {
		const rule = scene(st).arm ?? "";
		const labels = [...rule.matchAll(/>([^<]+)<\/text>/g)].map((m) => m[1]);
		expect(labels).toEqual([
			"−20",
			"−10",
			"0",
			"10",
			"20",
			"30",
			"40",
			"50",
			"60",
			"70",
		]);
		expect(scene({ ...st, ruleDec: false }).arm).not.toContain("<text");
	});

	it("is drawn in every shape, with or without the scale", () => {
		const rules = new Set<string>();
		for (const ruleShape of ["straight", "crank"] as const)
			for (const ruleEnds of ["both", "one"] as const)
				for (const ruleDec of [true, false]) {
					const rule = scene({ ...st, ruleShape, ruleEnds, ruleDec }).arm;
					expect(rule).not.toMatch(/NaN|undefined/);
					rules.add(rule ?? "");
				}
		expect(rules.size).toBe(8);
	});

	it("draws a cranked alidade on the back", () => {
		const back = (alidadeShape: AstrolabeState["alidadeShape"]) =>
			scene({ ...st, view: "back", alidadeShape });
		expect(back("crank").arm).not.toBe(back("straight").arm);
		expect(back("crank").armId).toBe("alidade");
	});

	it("numbers the scale for the southern sky on a southern plate", () => {
		const rule = scene({ ...st, lat: -33.87 }).arm ?? "";
		expect(rule).toContain(">20</text>");
		expect(rule).toContain(">−70</text>");
	});
});

describe("view parts", () => {
	it("saves the back, the assembled front, or the plate and rete apart", () => {
		expect(viewParts({ ...st, view: "back", separated: true })).toEqual([
			"back",
		]);
		expect(viewParts(st)).toEqual(["front"]);
		expect(viewParts({ ...st, separated: true })).toEqual(["plate", "rete"]);
	});

	it("lays the rete on the assembled front", () => {
		const sc = scene(st);
		expect(partScene(sc, "front")).toBe(sc);
	});

	it("keeps the plate and the rete apart", () => {
		const sc = scene(st);
		const plate = partScene(sc, "plate");
		expect(plate.base).toBe(sc.base);
		expect([plate.rete, plate.arm]).toEqual([null, null]);
		const rete = partScene(sc, "rete");
		expect([rete.base, rete.defs, rete.arm]).toEqual(["", "", null]);
		expect(rete.rete).toBe(sc.rete);
	});

	it("takes the rete's shadow with it, and leaves none on the plate", () => {
		const sc = scene({ ...st, finish: "color" });
		const plate = partScene(sc, "plate");
		expect([plate.reteShadow, plate.armShadow]).toEqual([null, null]);
		const rete = partScene(sc, "rete");
		expect(rete.reteShadow).toBe(sc.reteShadow);
		expect(rete.defs).toContain('id="castShadow"');
	});
});

describe("rete", () => {
	const names = (sc: ReturnType<typeof scene>) =>
		[...(sc.rete ?? "").matchAll(/>([^<]+)<\/text>/g)].map((m) => m[1]);

	it("engraves the star names on the rete, turning with it", () => {
		const sc = scene(st);
		expect(names(sc)).toContain("Sirius");
		expect(names(scene({ ...st, starNames: "none" }))).not.toContain("Sirius");
	});

	it("names the stars and the signs each in the language chosen for them", () => {
		const sc = scene({ ...st, starNames: "ja", zodiac: "en" });
		expect(names(sc)).toContain("シリウス");
		expect(names(sc)).toContain("ARIES");
		expect(names(sc)).not.toContain("白羊宮");
	});

	it("gives a named star a longer pointer to carry its name", () => {
		const pointers = (s: AstrolabeState) => (scene(s).rete ?? "").length;
		expect(pointers(st)).toBeGreaterThan(
			pointers({ ...st, starNames: "none" }),
		);
	});

	it("is always cut out, with its cross bars", () => {
		const rete = scene(st).rete ?? "";
		expect(rete).toContain('class="re"');
		expect(rete).toMatch(/class="rf m-rete" d="M-[\d.]+,-2.5H/);
	});
});

describe("finish", () => {
	const color: AstrolabeState = { ...st, finish: "color" };

	it("draws black and white line art without shadows", () => {
		const sc = scene(st);
		expect([sc.reteShadow, sc.armShadow]).toEqual([null, null]);
		expect(sc.style).toContain("fill:#fff");
		expect(sc.style).not.toContain("url(#tx-");
	});

	it("fills each part with its own metal in colour", () => {
		const sc = scene(color);
		for (const m of MATERIALS) expect(sc.style).toContain(`url(#tx-${m})`);
		expect(sc.base).toContain("m-mater");
		expect(sc.base).toContain("m-plate");
		expect(sc.base).toContain("m-throne");
		expect(sc.rete).toContain("m-rete");
		expect(sc.arm).toContain("m-rule");
		expect(scene({ ...color, view: "back" }).arm).toContain("m-alidade");
	});

	it("casts the shadows of the turning parts in colour", () => {
		const sc = scene(color);
		expect(sc.reteShadow).toContain('class="sil"');
		expect(sc.armShadow).toContain('class="sil"');
		const svg = serializeScene(sc, { rete: 30, arm: 10 });
		expect(svg).toContain('filter="url(#castShadow)"');
		expect(svg).toContain("translate(1.8 2.4) rotate(30)");
	});

	it("carries the metals' images in a saved coloured drawing", () => {
		const images = Object.fromEntries(
			MATERIALS.map((m) => [m, `data:image/png;base64,${m}`]),
		) as MaterialImages;
		const svg = serializeScene(
			scene(color),
			{ rete: 0, arm: 0 },
			{
				materials: images,
			},
		);
		for (const m of MATERIALS) {
			expect(svg).toContain(`<pattern id="tx-${m}"`);
			expect(svg).toContain(images[m]);
		}
		const mono = serializeScene(
			scene(st),
			{ rete: 0, arm: 0 },
			{
				materials: images,
			},
		);
		expect(mono).not.toContain("<pattern");
	});

	it("applies the line width to black and white only", () => {
		const style = (s: AstrolabeState) => scene(s).style;
		expect(style({ ...st, lw: 2 })).not.toBe(style(st));
		expect(style({ ...color, lw: 2 })).toBe(style(color));
	});
});

describe("star pointers", () => {
	it("marks each star by its pointer's tip alone, with no dot on it", () => {
		expect(scene(st).rete).not.toContain('class="dot"');
	});
});

describe("frame", () => {
	it("leaves out the room for the throne when it is not shown", () => {
		const withThrone = scene(st).frame;
		const without = scene({ ...st, throne: false }).frame;
		expect(without.w).toBe(withThrone.w);
		expect(without.h).toBeLessThan(withThrone.h);
		expect(without.h).toBeCloseTo(without.w);
	});

	it("makes room for the ring at the size asked for", () => {
		const full = buildScene(st);
		const small = buildScene(st, { ring: 0.8 });
		// 0.2 of the ring's diameter (76) less.
		expect(full.frame.h - small.frame.h).toBeCloseTo(15.2);
		expect(printSizeMm(small.frame).h).toBeLessThan(printSizeMm(full.frame).h);
		expect(small.base).not.toBe(full.base);
	});

	it("saves an image that fits the screen its size is named after", () => {
		// With or without the throne, and with the ring drawn smaller.
		const frames = [frameBox(true), frameBox(true, 0.8), frameBox(false)];
		for (const resolution of RESOLUTIONS)
			for (const f of frames) {
				const size = exportSizePx({ resolution }, f);
				expect(size.w).toBeLessThanOrEqual(SCREENS[resolution].w);
				expect(size.h).toBe(SCREENS[resolution].h);
				expect(size.w / size.h).toBeCloseTo(f.w / f.h, 2);
			}
	});

	it("prints on A4 and Letter inside margins of 10 mm", () => {
		const size = printSizeMm(scene(st).frame);
		expect(size.w).toBeLessThanOrEqual(210 - 20);
		expect(size.h).toBeLessThanOrEqual(279 - 20);
	});
});

describe("limb", () => {
	it("numbers the hours 1 to 12 twice in Arabic numerals", () => {
		const base = scene({ ...st, hourStyle: "arabic" }).base;
		expect(base.match(/>12<\/text>/g)?.length).toBeGreaterThanOrEqual(2);
		expect(base).not.toContain(">XII<");
		expect(base).not.toContain('>0</text><text x="0"');
	});
});

describe("colour lighting", () => {
	const color: AstrolabeState = { ...st, finish: "color" };

	it("engraves in black and edges the parts in darker brass", () => {
		const sc = scene(color);
		expect(sc.style).toMatch(/\.n\{fill:none;stroke:#000/);
		expect(sc.style).toMatch(/text\{[^}]*fill:#000/);
		expect(sc.style).toMatch(/\.edge\{stroke:rgba/);
		expect(sc.base).toContain('class="k edge"');
	});

	it("lights only the edges: no gloss or sheen over the faces", () => {
		const sc = scene(color);
		const all = [sc.defs, sc.base, sc.style].join("");
		expect(all).not.toMatch(/gloss|sheen|glint|rimLight|mix-blend/);
	});

	it("bevels the edges of every part, on whatever lies below", () => {
		const sc = scene(color);
		for (const id of ["bv-mater", "bv-throne", "bv-ring"])
			expect(sc.base).toContain(`id="${id}-hi"`);
		const svg = serializeScene(sc, { rete: 30, arm: 10 });
		expect(svg).toContain('mask id="bv-rete-hi"');
		expect(svg).toContain('mask id="bv-rule-lo"');
		expect(svg).toContain(
			'class="gl" transform="translate(0.3 0.4) rotate(30)"',
		);
		expect(scene(st).base).not.toContain('class="gl"');
		expect(scene(st).base).not.toContain("bevel");
	});

	it("moves the bevel's band away from the light however the part turns", () => {
		const band = (rot: number) =>
			/<mask id="x-hi"[^>]*>.*?translate\(([-\d.]+) ([-\d.]+)\)/
				.exec(bevel('<path class="sil" d="M0,0"/>', "x", rot))
				?.slice(1)
				.map(Number) ?? [];
		const [x0, y0] = band(0);
		expect(x0).toBeGreaterThan(0);
		expect(y0).toBeGreaterThan(0);
		// Turned half round, the part's own frame is upside down.
		const [x1, y1] = band(180);
		expect(x1).toBeCloseTo(-x0);
		expect(y1).toBeCloseTo(-y0);
	});

	it("casts one soft shadow for the mater, the throne, the shackle and the ring", () => {
		const sc = scene(color);
		expect(sc.base.match(/filter="url\(#groundShadow\)"/g)).toHaveLength(1);
		const ground =
			/<g opacity="0.4" filter="url\(#groundShadow\)">(.*?)<\/g><\/g>/.exec(
				sc.base,
			)?.[1];
		expect(ground?.match(/class="sil"/g)).toHaveLength(4);
		const noThrone = scene({ ...color, throne: false }).base;
		expect(noThrone).not.toContain("m-throne");
	});

	it("keeps only the thick and middling lines and the text in the grooves", () => {
		const art =
			'<g id="x" clip-path="url(#c)"><line class="t" x1="0"/><line class="n" x1="1"/>' +
			'<circle class="k m-mater" r="2"/><rect class="n m-alidade"/><path class="k" d="M0"/>' +
			'<line class="n dash" x1="2"/><text x="0">A</text></g>';
		expect(grooveArt(art)).toBe(
			'<g clip-path="url(#c)"><line class="n" x1="1"/><path class="k" d="M0"/>' +
				'<line class="n dash" x1="2"/><text x="0">A</text></g>',
		);
	});

	it("marks the moved copies in the bevel so that it can follow the turn", () => {
		const b = bevel('<path class="sil" d="M0"/>', "bv-x", 90);
		expect(b).toContain(`data-shift="1" transform="${bevelShift(90, 1)}"`);
		expect(b).toContain(`data-shift="-1" transform="${bevelShift(90, -1)}"`);
		// Light from the upper left: unturned, the light band's copy moves
		// down and to the right; turned a quarter, the same way on the screen.
		expect(bevelShift(0, 1)).toBe("translate(0.66 0.88)");
		expect(bevelShift(90, 1)).toBe("translate(0.88 -0.66)");
	});

	it("blurs the shadows within the frame, not within each narrow part", () => {
		const sc = scene(color);
		const f = sc.frame;
		expect(sc.defs).toContain(
			`<filter id="castShadow" filterUnits="userSpaceOnUse" x="${f.x - 10}" y="${f.y - 10}" width="${f.w + 20}" height="${f.h + 20}">`,
		);
		const rete = partScene(sc, "rete");
		expect(rete.defs).toContain(`x="${sc.reteFrame.x - 10}"`);
	});

	it("puts the pin's head over the arm, unturned", () => {
		const front = serializeScene(scene(color), { rete: 0, arm: 30 });
		const rule = front.slice(front.indexOf('<g id="rule"'));
		// After the arm's group closes: the head is round, so it does not turn.
		const armEnd = rule.indexOf(
			"</g></g>",
			rule.indexOf('mask id="bv-rule-lo"'),
		);
		expect(armEnd).toBeGreaterThan(0);
		expect(armEnd).toBeLessThan(rule.indexOf('mask id="pin-rule-lo"'));
		expect(rule).toContain('filter="url(#pinShadow)"');
		expect(scene({ ...st, finish: "mono" }).arm).toContain('class="n m-ring"');
		expect(scene(color).arm).not.toContain("m-ring");
	});

	it("turns the metal over on the back for the parts seen from behind", () => {
		const back = scene({ ...color, view: "back" }).style;
		expect(back).toContain("url(#tx-mater-r)");
		expect(back).toContain("url(#tx-throne-r)");
		expect(back).toContain("url(#tx-alidade)");
		expect(scene(color).style).not.toContain("-r)");
		const images = Object.fromEntries(
			MATERIALS.map((m) => [m, `${m}.png`]),
		) as MaterialImages;
		expect(materialDefs(images)).toContain(
			'id="tx-mater-r" patternUnits="userSpaceOnUse"',
		);
		expect(materialDefs(images)).toMatch(/tx-mater-r"[^>]*scale\(-1 1\)/);
	});
});

describe("words on the front and the back", () => {
	const words = (s: AstrolabeState) => scene(s).base;

	it("puts the plate's words in the plate's language", () => {
		expect(words({ ...st, plateLabels: "en" })).toContain(">EAST<");
		expect(words({ ...st, plateLabels: "la" })).toContain(">ORIENS<");
		expect(words({ ...st, plateLabels: "none" })).not.toContain(">ORIENS<");
	});

	it("puts the months and the back's signs each in their own language", () => {
		const back = words({
			...st,
			view: "back",
			calendar: "ja",
			zodiacRing: "la",
			// The rete's signs are set apart from the back's.
			zodiac: "symbol",
		});
		expect(back).toContain(">1月<");
		expect(back).toContain(">TAVRVS<");
		expect(words({ ...st, view: "back", zodiacRing: "symbol" })).not.toContain(
			">TAVRVS<",
		);
	});
});
