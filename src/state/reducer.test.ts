import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_STATE } from "./defaults";
import { effectiveObliquity, siderealTime, withDerived } from "./derive";
import { reducer } from "./reducer";

// Derived values (sidereal time, rule angle) filled in.
const base = withDerived({
	...DEFAULT_STATE,
	dt: "2026-03-20T12:00",
	followNow: false,
});
const hoursApart = (a: number, b: number) => (((a - b) % 24) + 24) % 24;

describe("reducer", () => {
	it("fills in latitude and longitude from a preset region", () => {
		const st = reducer(
			{ ...base, preset: "" },
			{ type: "set", key: "preset", value: "london" },
		);
		expect(st.lat).toBeCloseTo(51.48, 2);
		expect(st.lon).toBe(0);
	});

	it("clears the preset when the latitude is edited", () => {
		expect(reducer(base, { type: "set", key: "lat", value: 40 }).preset).toBe(
			"",
		);
	});

	it("derives sidereal time from the date and the longitude", () => {
		const a = reducer(base, { type: "set", key: "lon", value: 0 });
		const b = reducer(base, { type: "set", key: "lon", value: 15 });
		expect(hoursApart(b.lst, a.lst)).toBeCloseTo(1, 6);
	});

	it("moves the clock when the rete is turned", () => {
		const st = reducer(
			{ ...base, followNow: true },
			{ type: "rotateRete", delta: 30 },
		);
		expect(hoursApart(st.lst, base.lst)).toBeCloseTo(2, 6);
		// Two sidereal hours are a little under two hours of the clock.
		expect(st.dt).toBe("2026-03-20T14:00");
		expect(st.followNow).toBe(false);
		expect(reducer(st, { type: "rotateRete", delta: -30 - 360 }).dt).toBe(
			"2026-03-19T12:04",
		);
	});

	it("moves the clock forward as the slider moves right, however far", () => {
		const at1 = reducer(base, { type: "set", key: "lst", value: 1 });
		const at20 = reducer(at1, { type: "set", key: "lst", value: 20 });
		expect(at20.lst).toBeCloseTo(20, 9);
		expect(new Date(at20.dt).getTime()).toBeGreaterThan(
			new Date(at1.dt).getTime(),
		);
	});

	it("turns the rete from the slider by moving the clock too", () => {
		const st = reducer(base, { type: "set", key: "lst", value: base.lst + 1 });
		expect(st.lst).toBeCloseTo(base.lst + 1, 9);
		expect(st.dt).toBe("2026-03-20T13:00");
	});

	it("keeps turns smaller than a minute of the clock", () => {
		let st = base;
		// Four turns of 0.02°, together about a third of a minute.
		for (let i = 0; i < 4; i++)
			st = reducer(st, { type: "rotateRete", delta: 0.02 });
		expect(st.dt).toBe(base.dt);
		expect(hoursApart(st.lst, base.lst) * 15).toBeCloseTo(0.08, 9);
		// Other changes leave the turn alone...
		st = reducer(st, { type: "set", key: "starNames", value: "none" });
		expect(hoursApart(st.lst, base.lst) * 15).toBeCloseTo(0.08, 9);
		// ...but setting the date turns the rete to match it.
		st = reducer(st, { type: "set", key: "dt", value: "2026-03-20T12:01" });
		expect(st.lst).toBeCloseTo(siderealTime(st) ?? Number.NaN, 9);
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
			const st = reducer({ ...base, followNow: false }, { type: "now" });
			expect(st.followNow).toBe(true);
			expect(st.dt).toBe("2026-06-01T09:30");
		});
	});

	it("carries on from the obliquity worked out when it is let go", () => {
		const held = effectiveObliquity(base);
		const st = reducer(base, { type: "set", key: "autoEps", value: false });
		expect(st.eps).toBeCloseTo(held, 2);
		expect(effectiveObliquity(st)).toBeCloseTo(held, 2);
	});

	it("carries on from the tropic as the limit when it is let go", () => {
		const st = reducer(base, { type: "set", key: "limitAuto", value: false });
		expect(st.limitDec).toBe(-23.5);
	});

	it("keeps the user's own value when a switch lets it go", () => {
		const own = { ...base, eps: 22, limitDec: -40 };
		expect(
			reducer(own, { type: "set", key: "autoEps", value: false }).eps,
		).toBe(22);
		expect(
			reducer(own, { type: "set", key: "limitAuto", value: false }).limitDec,
		).toBe(-40);
	});

	it("keeps the values entered when a switch is turned back on", () => {
		const off = { ...base, autoEps: false, eps: 22, limitAuto: false };
		expect(reducer(off, { type: "set", key: "autoEps", value: true }).eps).toBe(
			22,
		);
	});

	it("stops following the Sun when the rule is turned by hand", () => {
		const st = reducer(base, { type: "set", key: "ruleAngle", value: 45 });
		expect(st.ruleSun).toBe(false);
		expect(st.ruleAngle).toBe(45);
	});
});
