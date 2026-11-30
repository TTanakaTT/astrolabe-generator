import { describe, expect, it } from "vitest";
import { cssUrl } from "./texture";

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
