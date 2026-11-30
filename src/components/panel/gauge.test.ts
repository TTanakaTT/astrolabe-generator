import { describe, expect, it } from "vitest";
import { scrollForSlider, scrollFraction } from "./gauge";

describe("scrollFraction", () => {
	it("runs from 0 at the top to 1 at the bottom", () => {
		expect(scrollFraction(0, 1000, 400)).toBe(0);
		expect(scrollFraction(300, 1000, 400)).toBe(0.5);
		expect(scrollFraction(600, 1000, 400)).toBe(1);
	});

	it("stays within 0 and 1 while the box bounces past its ends", () => {
		expect(scrollFraction(-20, 1000, 400)).toBe(0);
		expect(scrollFraction(640, 1000, 400)).toBe(1);
	});

	it("is null when the content fits", () => {
		expect(scrollFraction(0, 400, 400)).toBeNull();
		expect(scrollFraction(0, 400.5, 400)).toBeNull();
	});
});

describe("scrollForSlider", () => {
	it("maps the slider's travel onto the scroll range", () => {
		expect(scrollForSlider(0, 200, 600)).toBe(0);
		expect(scrollForSlider(100, 200, 600)).toBe(300);
		expect(scrollForSlider(200, 200, 600)).toBe(600);
	});

	it("stops at the ends of the slot", () => {
		expect(scrollForSlider(-30, 200, 600)).toBe(0);
		expect(scrollForSlider(260, 200, 600)).toBe(600);
	});

	it("is 0 when there is no travel or nothing to scroll", () => {
		expect(scrollForSlider(50, 0, 600)).toBe(0);
		expect(scrollForSlider(50, 200, 0)).toBe(0);
	});
});
