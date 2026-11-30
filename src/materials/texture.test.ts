import { describe, expect, it } from "vitest";
import { cssUrl, isSvg } from "./texture";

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
