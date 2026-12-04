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
	diameter: 260,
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

	it("opens older links at the nearest of the sizes", () => {
		expect(stateFromHash("#diameter=160").diameter).toBe(180);
		expect(stateFromHash("#diameter=1000").diameter).toBe(260);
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
