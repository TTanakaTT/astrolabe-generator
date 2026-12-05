import { describe, expect, it } from "vitest";
import { MATERIALS, type MaterialImages } from "../drawing/finish";
import { metalLoader } from "./metalLoader";

const SOURCES = Object.fromEntries(
	MATERIALS.map((m) => [m, `/${m}.webp`]),
) as MaterialImages;
const DELAYS = [10, 20, 30];

/**
 * A fake image loader: `failures` tells how many times each address (before
 * its retry mark) fails before it loads; Infinity fails every time.
 */
function fakeLoad(failures: Record<string, number> = {}) {
	const fetched: string[] = [];
	const load = async (src: string) => {
		fetched.push(src);
		const base = src.split("?")[0];
		const left = failures[base] ?? 0;
		if (left > 0) {
			failures[base] = left - 1;
			throw new Error(`cannot load ${src}`);
		}
		return { src };
	};
	return { load, fetched };
}

const noWait = async () => {};

describe("metalLoader", () => {
	it("gives the address of every metal and holds each image", async () => {
		const { load } = fakeLoad();
		const loader = metalLoader(SOURCES, { load, delays: DELAYS, wait: noWait });
		expect(await loader.load()).toEqual(SOURCES);
		expect([...loader.held.keys()].sort()).toEqual([...MATERIALS].sort());
	});

	it("tries a failing image again, fetching it afresh", async () => {
		const { load, fetched } = fakeLoad({ "/rete.webp": 2 });
		const loader = metalLoader(SOURCES, { load, delays: DELAYS, wait: noWait });
		const images = await loader.load();
		expect(images.rete).toBe("/rete.webp?retry=2");
		expect(fetched.filter((s) => s.startsWith("/rete.webp"))).toEqual([
			"/rete.webp",
			"/rete.webp?retry=1",
			"/rete.webp?retry=2",
		]);
	});

	it("loads the images once", async () => {
		const { load, fetched } = fakeLoad();
		const loader = metalLoader(SOURCES, { load, delays: DELAYS, wait: noWait });
		const first = loader.load();
		expect(loader.load()).toBe(first);
		await first;
		await loader.load();
		expect(fetched).toHaveLength(MATERIALS.length);
	});

	it("fails once an image fails every try, and starts again when next asked", async () => {
		const failures = { "/rule.webp": Number.POSITIVE_INFINITY };
		const { load, fetched } = fakeLoad(failures);
		const loader = metalLoader(SOURCES, { load, delays: DELAYS, wait: noWait });
		await expect(loader.load()).rejects.toThrow("cannot load /rule.webp");
		expect(fetched.filter((s) => s.startsWith("/rule.webp"))).toHaveLength(
			DELAYS.length + 1,
		);
		expect(loader.held.has("rule")).toBe(false);

		// The connection comes back: only the image that failed is fetched again.
		failures["/rule.webp"] = 0;
		fetched.length = 0;
		const images = await loader.load();
		expect(images.rule).toBe("/rule.webp");
		expect(fetched).toEqual(["/rule.webp"]);
		expect(loader.held.size).toBe(MATERIALS.length);
	});
});
