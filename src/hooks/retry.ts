/** Resolves after `ms` milliseconds. */
export const sleep = (ms: number) =>
	new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Runs `attempt`, and while it fails runs it again after each wait in
 * `delays` (milliseconds) in turn. Rejects with the last failure once the
 * waits run out. `attempt` is told which try it is, counted from 0.
 */
export async function retry<T>(
	attempt: (n: number) => Promise<T>,
	delays: readonly number[],
	wait: (ms: number) => Promise<void> = sleep,
): Promise<T> {
	let n = 0;
	while (true) {
		try {
			return await attempt(n);
		} catch (error) {
			if (n >= delays.length) throw error;
			await wait(delays[n]);
			n++;
		}
	}
}

/**
 * The address to fetch a file from on try `n`: from the second try on it is
 * marked with the try, so that the browser fetches it afresh rather than
 * giving back what failed before. A data URL is left as it is.
 */
export function retryUrl(src: string, n: number): string {
	if (n === 0 || src.startsWith("data:")) return src;
	return `${src}${src.includes("?") ? "&" : "?"}retry=${n}`;
}
