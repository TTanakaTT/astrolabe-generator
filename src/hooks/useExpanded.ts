import { useCallback, useEffect, useState } from "react";

/**
 * Whether the drawing fills the whole screen. The page lays the drawing over
 * everything else; where the browser allows it, it also asks for real full
 * screen so that the address bar goes away. Leaving the browser's full screen
 * (Back, Esc) also leaves this mode.
 */
export function useExpanded() {
	const [expanded, setExpanded] = useState(false);

	useEffect(() => {
		if (!expanded) return;
		const root = document.documentElement;
		root.classList.add("is-expanded");
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") setExpanded(false);
		};
		const onFullscreenChange = () => {
			if (!document.fullscreenElement) setExpanded(false);
		};
		window.addEventListener("keydown", onKey);
		document.addEventListener("fullscreenchange", onFullscreenChange);
		return () => {
			root.classList.remove("is-expanded");
			window.removeEventListener("keydown", onKey);
			document.removeEventListener("fullscreenchange", onFullscreenChange);
			if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
		};
	}, [expanded]);

	const toggle = useCallback(() => {
		if (!expanded) {
			// Not every browser can do this (iPhone Safari cannot); the page
			// still covers the screen without it.
			document.documentElement.requestFullscreen?.().catch(() => {});
		}
		setExpanded(!expanded);
	}, [expanded]);

	return [expanded, toggle] as const;
}
