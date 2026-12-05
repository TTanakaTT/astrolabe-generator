import {
	MATERIALS,
	type Material,
	type MaterialImages,
} from "../drawing/finish";
import { retry, retryUrl, sleep } from "./retry";

export interface MetalLoaderOptions<T> {
	/** Loads one image; rejects if it cannot be fetched or shown. */
	load: (src: string) => Promise<T>;
	/** Waits before each new try at an image, in milliseconds. */
	delays: readonly number[];
	wait?: (ms: number) => Promise<void>;
}

export interface MetalLoader<T> {
	/**
	 * Loads every metal's image and gives the address each came from. The
	 * images are loaded once: later calls give the same answer. If one still
	 * fails after its tries, it rejects, and the next call tries again the
	 * images that are not yet in.
	 */
	load: () => Promise<MaterialImages>;
	/**
	 * The images that are in, one to a metal, kept so that the browser keeps
	 * them ready to paint rather than dropping them and painting the parts
	 * without.
	 */
	held: ReadonlyMap<Material, T>;
}

/** A loader of the metals' images at `sources`, each tried again after each of `delays`. */
export function metalLoader<T>(
	sources: MaterialImages,
	{ load, delays, wait = sleep }: MetalLoaderOptions<T>,
): MetalLoader<T> {
	const held = new Map<Material, T>();
	const from = new Map<Material, string>();
	let loading: Promise<MaterialImages> | null = null;

	const loadOne = async (m: Material): Promise<[Material, string]> => {
		const done = from.get(m);
		if (done !== undefined) return [m, done];
		let url = sources[m];
		const img = await retry(
			(n) => {
				url = retryUrl(sources[m], n);
				return load(url);
			},
			delays,
			wait,
		);
		held.set(m, img);
		from.set(m, url);
		return [m, url];
	};

	const loadAll = (): Promise<MaterialImages> => {
		if (loading) return loading;
		const all = Promise.all(MATERIALS.map(loadOne)).then(
			(entries) => Object.fromEntries(entries) as MaterialImages,
		);
		loading = all;
		all.catch(() => {
			if (loading === all) loading = null;
		});
		return all;
	};

	return { load: loadAll, held };
}
