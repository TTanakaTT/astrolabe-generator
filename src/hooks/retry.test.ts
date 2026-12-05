import { describe, expect, it } from "vitest";
import { retry, retryUrl } from "./retry";

describe("retry", () => {
	const noWait = async () => {};

	it("gives back the first success", async () => {
		const tries: number[] = [];
		const result = await retry(
			async (n) => {
				tries.push(n);
				if (n < 2) throw new Error(`try ${n}`);
				return "ok";
			},
			[10, 20, 30],
			noWait,
		);
		expect(result).toBe("ok");
		expect(tries).toEqual([0, 1, 2]);
	});

	it("waits each delay in turn between tries", async () => {
		const waits: number[] = [];
		await expect(
			retry(
				async (n) => {
					throw new Error(`try ${n}`);
				},
				[10, 20],
				async (ms) => {
					waits.push(ms);
				},
			),
		).rejects.toThrow("try 2");
		expect(waits).toEqual([10, 20]);
	});

	it("tries once when there are no delays", async () => {
		let count = 0;
		await expect(
			retry(
				async () => {
					count++;
					throw new Error("no");
				},
				[],
				noWait,
			),
		).rejects.toThrow("no");
		expect(count).toBe(1);
	});
});

describe("retryUrl", () => {
	it("leaves the first try as it is", () => {
		expect(retryUrl("./assets/rete.webp", 0)).toBe("./assets/rete.webp");
	});

	it("marks later tries so that the browser fetches them afresh", () => {
		expect(retryUrl("./assets/rete.webp", 2)).toBe(
			"./assets/rete.webp?retry=2",
		);
		expect(retryUrl("/rete.webp?v=1", 1)).toBe("/rete.webp?v=1&retry=1");
	});

	it("leaves a data URL as it is", () => {
		expect(retryUrl("data:image/webp;base64,AAAA", 3)).toBe(
			"data:image/webp;base64,AAAA",
		);
	});
});
