import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_STATE } from "./defaults";
import { reducer } from "./reducer";

// Pass through the reducer once so that derived values (sidereal time, rule angle) are filled in.
const base = reducer(
	{ ...DEFAULT_STATE, dt: "2026-03-20T12:00" },
	{ type: "set", key: "view", value: "front" },
);
const hoursApart = (a: number, b: number) => (((a - b) % 24) + 24) % 24;

describe("reducer", () => {
	it("fills in latitude and longitude from a preset city", () => {
		const st = reducer(
			{ ...base, preset: "" },
			{ type: "set", key: "preset", value: "london" },
		);
		expect(st.lat).toBeCloseTo(51.5, 0);
		expect(st.lon).toBeCloseTo(-0.1, 0);
	});

	it("clears the preset when the latitude is edited", () => {
		expect(reducer(base, { type: "set", key: "lat", value: 40 }).preset).toBe(
			"",
		);
	});

	it("derives sidereal time from the date while linked", () => {
		const a = reducer(base, { type: "set", key: "lon", value: 0 });
		const b = reducer(base, { type: "set", key: "lon", value: 15 });
		expect(hoursApart(b.lst, a.lst)).toBeCloseTo(1, 6);
	});

	it("unlinks sidereal time when the rete is turned by hand", () => {
		const st = reducer(base, { type: "rotateRete", delta: 30 });
		expect(st.linkTime).toBe(false);
		expect(hoursApart(st.lst, base.lst)).toBeCloseTo(2, 6);
	});

	describe("following the present moment", () => {
		afterEach(() => {
			vi.useRealTimers();
		});

		it("keeps the date at the present while following it", () => {
			vi.useFakeTimers({ now: new Date(2026, 5, 1, 9, 30) });
			const st = reducer({ ...base, followNow: true }, { type: "tick" });
			expect(st.dt).toBe("2026-06-01T09:30");
			expect(reducer(st, { type: "tick" })).toBe(st);
		});

		it("stops following once a date is entered", () => {
			const st = reducer(
				{ ...base, followNow: true },
				{ type: "set", key: "dt", value: "2026-01-02T03:04" },
			);
			expect(st.followNow).toBe(false);
			expect(reducer(st, { type: "tick" }).dt).toBe("2026-01-02T03:04");
		});

		it("follows the present again from the Now button", () => {
			vi.useFakeTimers({ now: new Date(2026, 5, 1, 9, 30) });
			const st = reducer(
				{ ...base, followNow: false, linkTime: false },
				{ type: "now" },
			);
			expect(st.followNow).toBe(true);
			expect(st.linkTime).toBe(true);
			expect(st.dt).toBe("2026-06-01T09:30");
		});
	});

	it("stops following the Sun when the rule is turned by hand", () => {
		const st = reducer(base, { type: "set", key: "ruleAngle", value: 45 });
		expect(st.ruleSun).toBe(false);
		expect(st.ruleAngle).toBe(45);
	});
});
