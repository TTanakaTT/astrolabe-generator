import { useEffect, useReducer } from "react";
import i18n, { currentLanguage } from "../i18n";
import { withDerived } from "./derive";
import { stateFromHash, writeHash } from "./hash";
import { reducer } from "./reducer";

const HASH_DELAY_MS = 350;
/** How often the date is brought up to the present while following it. */
const TICK_MS = 1000;

/**
 * Astrolabe settings, initialised from and mirrored to the URL fragment. While
 * the date follows the present moment it is kept up to date here.
 */
export function useAstrolabeState() {
	const [state, dispatch] = useReducer(reducer, undefined, () =>
		withDerived(
			stateFromHash(location.hash, currentLanguage(i18n.resolvedLanguage)),
		),
	);

	useEffect(() => {
		const timer = setTimeout(() => writeHash(state), HASH_DELAY_MS);
		return () => clearTimeout(timer);
	}, [state]);

	useEffect(() => {
		if (!state.followNow) return;
		dispatch({ type: "tick" });
		const timer = setInterval(() => dispatch({ type: "tick" }), TICK_MS);
		return () => clearInterval(timer);
	}, [state.followNow]);

	return [state, dispatch] as const;
}
