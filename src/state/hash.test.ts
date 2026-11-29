import { describe, expect, it } from "vitest";
import { DEFAULT_STATE } from "./defaults";
import { stateFromHash, stateToHash } from "./hash";
import type { AstrolabeState } from "./types";

const sample: AstrolabeState = {
	...DEFAULT_STATE,
	dt: "2026-03-20T12:00",
	followNow: false,
	lat: -33.87,
	lon: 151.21,
	preset: "sydney",
	twilight: "all",
	bars: false,
	linkTime: false,
	lst: 6.5,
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

	it("leaves out values that follow from other settings", () => {
		const hash = stateToHash({ ...sample, linkTime: true, ruleSun: true });
		expect(hash).not.toContain("lst=");
		expect(hash).not.toContain("ruleAngle=");
	});

	it("accepts renamed keys from older links and ignores unknown ones", () => {
		const st = stateFromHash("#lang=la&unknown=1&lat=abc");
		expect(st.chartLang).toBe("la");
		expect(st.lat).toBe(DEFAULT_STATE.lat);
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
