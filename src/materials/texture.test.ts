import { describe, expect, it } from "vitest";
import { cssUrl, isSvg, textureApplier } from "./texture";

describe("cssUrl", () => {
	it("quotes an address", () => {
		expect(cssUrl("./assets/texture.svg")).toBe('url("./assets/texture.svg")');
		expect(cssUrl("blob:https://example.org/1234")).toBe(
			'url("blob:https://example.org/1234")',
		);
	});

	it("escapes what would end the string early", () => {
		expect(cssUrl('a"b\\c')).toBe('url("a\\"b\\\\c")');
		expect(cssUrl("a\nb")).toBe('url("a\\a b")');
	});
});

describe("isSvg", () => {
	it("knows an SVG by its name or data URL", () => {
		expect(isSvg("./assets/texture-abc.svg")).toBe(true);
		expect(isSvg("/src/materials/texture.svg?import")).toBe(true);
		expect(isSvg("data:image/svg+xml,%3Csvg")).toBe(true);
	});

	it("leaves other images alone", () => {
		expect(isSvg("brass.png")).toBe(false);
		expect(isSvg("blob:https://example.org/1234")).toBe(false);
		expect(isSvg("data:image/png;base64,AAAA")).toBe(false);
	});
});

describe("textureApplier", () => {
	/** A page whose bitmaps are finished one by one, when the test says. */
	function fakeHost() {
		const sets: string[] = [];
		const revoked: string[] = [];
		const pending: (() => void)[] = [];
		let made = 0;
		const host = {
			set: (css: string) => sets.push(css),
			revoke: (url: string) => revoked.push(url),
			rasterize: () =>
				new Promise<string>((done) => {
					const url = `blob:${++made}`;
					pending.push(() => done(url));
				}),
		};
		return { host, sets, revoked, pending };
	}

	it("shows an image that needs no drawing as it is", async () => {
		const { host, sets } = fakeHost();
		await textureApplier(host)("brass.png");
		expect(sets).toEqual(['url("brass.png")']);
	});

	it("shows only the latest image asked for", async () => {
		const { host, sets, revoked, pending } = fakeHost();
		const apply = textureApplier(host);
		const slow = apply("old.svg");
		await apply("new.png");
		pending[0]();
		await slow;
		expect(sets).toEqual(['url("new.png")']);
		expect(revoked).toEqual(["blob:1"]);
	});

	it("lets go of a bitmap once another image takes its place", async () => {
		const { host, sets, revoked, pending } = fakeHost();
		const apply = textureApplier(host);
		const first = apply("a.svg");
		pending[0]();
		await first;
		const second = apply("b.svg");
		pending[1]();
		await second;
		expect(sets).toEqual(['url("blob:1")', 'url("blob:2")']);
		expect(revoked).toEqual(["blob:1"]);
	});
});
