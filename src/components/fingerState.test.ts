import { describe, expect, it } from "vitest";
import { fingerState } from "./fingerState";

describe("fingerState", () => {
	it("casts a shadow from a mouse or pen over a control", () => {
		expect(fingerState("mouse", true, false)).toBe("over");
		expect(fingerState("pen", true, false)).toBe("over");
	});

	it("draws the shadow in while the button is held", () => {
		expect(fingerState("mouse", true, true)).toBe("pressing");
	});

	it("casts none away from the controls", () => {
		expect(fingerState("mouse", false, false)).toBe("away");
		expect(fingerState("mouse", false, true)).toBe("away");
	});

	it("casts none from a touch", () => {
		expect(fingerState("touch", true, false)).toBe("away");
		expect(fingerState("touch", true, true)).toBe("away");
	});
});
