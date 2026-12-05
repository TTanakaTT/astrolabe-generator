import { describe, expect, it } from "vitest";
import { norm180 } from "../astro/math";
import { DEFAULT_STATE } from "./defaults";
import { siderealTime } from "./derive";
import { stateFromHash, stateToHash } from "./hash";
import type { AstrolabeState } from "./types";

const sample: AstrolabeState = {
	...DEFAULT_STATE,
	dt: "2026-03-20T12:00",
	followNow: false,
	lat: -33.87,
	lon: 151.21,
	preset: "parkes",
	twilight: "all",
	finish: "mono",
	resolution: "4k",
};

describe("URL hash", () => {
	it("round-trips the settings", () => {
		expect(stateFromHash(stateToHash(sample))).toEqual(sample);
	});

	it("only stores values that differ from the defaults", () => {
		const hash = stateToHash({ ...DEFAULT_STATE, lat: 40, preset: "" });
		expect(hash).toBe("#preset=&lat=40");
	});

	it("leaves the date out while it follows the present moment", () => {
		expect(stateToHash({ ...DEFAULT_STATE, dt: "2026-03-20T12:00" })).toBe("#");
		const st = stateFromHash("#");
		expect(st.followNow).toBe(true);
		expect(st.dt).not.toBe("");
	});

	it("stores a date that was set by hand", () => {
		const hash = stateToHash({
			...DEFAULT_STATE,
			dt: "2026-03-20T12:00",
			followNow: false,
		});
		expect(hash).toBe("#dt=2026-03-20T12%3A00&followNow=0");
	});

	it("opens older links, which always carried the date, at that date", () => {
		const st = stateFromHash("#dt=2026-03-20T12%3A00&epoch=1900");
		expect(st.dt).toBe("2026-03-20T12:00");
		expect(st.followNow).toBe(false);
	});

	it("opens a link with an unknown image size at the default size", () => {
		expect(stateFromHash("#resolution=8k").resolution).toBe("fhd");
	});

	it("leaves out values that follow from other settings", () => {
		const hash = stateToHash({ ...sample, lst: 6.5, ruleSun: true });
		expect(hash).not.toContain("lst=");
		expect(hash).not.toContain("ruleAngle=");
	});

	it("moves the clock of older links that turned the rete apart from the date", () => {
		const st = stateFromHash(
			"#dt=2026-03-20T12%3A00&lon=139.54&linkTime=0&lst=6.5",
		);
		expect(st.lst).toBe(6.5);
		expect(st.dt.slice(0, 10)).toBe("2026-03-20");
		// One minute of time turns the rete by about a quarter of a degree.
		expect(Math.abs((siderealTime(st) ?? 0) - 6.5) * 60).toBeLessThan(0.51);
	});

	it("opens an older link that left out a turn of 0h with the rete at 0h", () => {
		const st = stateFromHash("#dt=2026-03-20T12%3A00&linkTime=0");
		expect(st.lst).toBe(0);
		expect(Math.abs(norm180((siderealTime(st) ?? 1) * 15))).toBeLessThan(0.26);
	});

	it("keeps the rete's turn in the link when there is no date to follow from", () => {
		const hash = stateToHash({
			...DEFAULT_STATE,
			dt: "",
			followNow: false,
			lst: 5,
		});
		expect(hash).toContain("lst=5");
	});

	it("ignores unknown keys and values it cannot read", () => {
		const st = stateFromHash("#unknown=1&lat=abc&starNames=klingon");
		expect(st.lat).toBe(DEFAULT_STATE.lat);
		expect(st.starNames).toBe(DEFAULT_STATE.starNames);
		expect("unknown" in st).toBe(false);
	});

	it("round-trips the language of each part's words", () => {
		const st = {
			...DEFAULT_STATE,
			plateLabels: "en",
			starNames: "ja",
			zodiac: "symbol",
			zodiacRing: "ja",
			calendar: "none",
		} as const;
		const back = stateFromHash(stateToHash(st));
		expect(back.plateLabels).toBe("en");
		expect(back.starNames).toBe("ja");
		expect(back.zodiac).toBe("symbol");
		expect(back.zodiacRing).toBe("ja");
		expect(back.calendar).toBe("none");
	});

	describe("older links with one language for every word", () => {
		const text = (st: AstrolabeState) => [
			st.plateLabels,
			st.starNames,
			st.zodiac,
			st.zodiacRing,
			st.calendar,
		];

		it("puts each part's words in that language", () => {
			expect(text(stateFromHash("#chartLang=ja"))).toEqual([
				"ja",
				"ja",
				"ja",
				"ja",
				"ja",
			]);
			expect(text(stateFromHash("#lang=en"))).toEqual([
				"en",
				"en",
				"en",
				"en",
				"en",
			]);
		});

		it("reads following the interface as the interface's language", () => {
			expect(stateFromHash("#chartLang=auto", "ja").calendar).toBe("ja");
			expect(stateFromHash("#chartLang=auto", "en").calendar).toBe("en");
		});

		it("keeps what was switched off, and the signs' symbols on both faces", () => {
			const st = stateFromHash(
				"#chartLang=en&starNames=0&calendar=0&plateLabels=1&zodiacStyle=symbol",
			);
			expect(text(st)).toEqual(["en", "none", "symbol", "symbol", "none"]);
			expect(stateFromHash("#zodiacRing=0").zodiacRing).toBe("none");
		});

		it("names the signs and the stars as before when no language was given", () => {
			expect(stateFromHash("#zodiacStyle=name").zodiac).toBe("la");
			expect(stateFromHash("#zodiacStyle=name").zodiacRing).toBe("la");
			expect(stateFromHash("#starNames=1").starNames).toBe("en");
			expect(stateFromHash("#starNames=roman").starNames).toBe("en");
		});
	});

	it("opens the old plate and rete views as the front with the rete taken off", () => {
		for (const view of ["plate", "rete"]) {
			const st = stateFromHash(`#view=${view}`);
			expect(st.view).toBe("front");
			expect(st.separated).toBe(true);
		}
		expect(stateFromHash("#view=back").view).toBe("back");
		expect(stateFromHash("#view=sideways").view).toBe("front");
	});

	it("round-trips the separated front", () => {
		const st = { ...sample, separated: true };
		expect(stateFromHash(stateToHash(st))).toEqual(st);
	});
});
