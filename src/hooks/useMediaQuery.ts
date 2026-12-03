import { useCallback, useSyncExternalStore } from "react";

/** Whether the media query `query` matches, kept up to date. */
export function useMediaQuery(query: string): boolean {
	const subscribe = useCallback(
		(onChange: () => void) => {
			if (typeof matchMedia !== "function") return () => {};
			const list = matchMedia(query);
			list.addEventListener("change", onChange);
			return () => list.removeEventListener("change", onChange);
		},
		[query],
	);
	return useSyncExternalStore(
		subscribe,
		() => typeof matchMedia === "function" && matchMedia(query).matches,
		() => false,
	);
}
