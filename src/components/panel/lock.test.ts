import { describe, expect, it } from "vitest";
import { tugFor } from "./lock";

describe("tugFor", () => {
	it("moves the knob twice toward off and back", () => {
		const { keyframes } = tugFor(false);
		const moves = keyframes.filter((k) => k.transform !== "none");
		expect(moves).toHaveLength(2);
		expect(keyframes.at(0)?.transform).toBe("none");
		expect(keyframes.at(-1)?.transform).toBe("none");
	});

	it("dims the knob instead of moving it where motion is reduced", () => {
		const { keyframes } = tugFor(true);
		expect(keyframes.some((k) => "transform" in k)).toBe(false);
		expect(keyframes.filter((k) => k.filter !== "none")).toHaveLength(2);
	});

	it("acts on the knob in both cases", () => {
		expect(tugFor(false).options.pseudoElement).toBe("::before");
		expect(tugFor(true).options.pseudoElement).toBe("::before");
	});
});
