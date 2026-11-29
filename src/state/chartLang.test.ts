import { describe, expect, it } from "vitest";
import { chartLangChoice, resolveChartLang } from "./chartLang";

describe("chart language", () => {
	it("follows the interface when set to auto", () => {
		expect(resolveChartLang("auto", "ja")).toBe("ja");
		expect(resolveChartLang("auto", "en")).toBe("en");
		expect(resolveChartLang("la", "ja")).toBe("la");
	});

	it("stores the interface's own language as following it", () => {
		expect(chartLangChoice("ja", "ja")).toBe("auto");
		expect(chartLangChoice("en", "ja")).toBe("en");
		expect(chartLangChoice("la", "en")).toBe("la");
	});
});
