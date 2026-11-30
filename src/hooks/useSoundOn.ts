import { useSyncExternalStore } from "react";
import { isSoundOn, subscribeSound } from "../sound/sound";

/** Whether sounds are on, following changes made anywhere on the page. */
export const useSoundOn = () =>
	useSyncExternalStore(subscribeSound, isSoundOn, () => false);
