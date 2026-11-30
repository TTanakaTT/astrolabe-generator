import { useTranslation } from "react-i18next";
import { useSoundOn } from "../hooks/useSoundOn";
import { playSound, setSoundOn } from "../sound/sound";

/** A speaker, with sound waves while sounds are on and a cross while off. */
function SpeakerIcon({ on }: { on: boolean }) {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true" className="icon">
			<path d="M3.5 9.5h4l5-4.5v14l-5-4.5h-4z" />
			{on ? (
				<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
			) : (
				<path d="M16 9.5l5 5M21 9.5l-5 5" />
			)}
		</svg>
	);
}

/** A key in the top bar that turns the interface sounds on and off. */
export function SoundSwitch() {
	const { t } = useTranslation();
	const on = useSoundOn();
	const label = t(on ? "sound.turnOff" : "sound.turnOn");
	return (
		<span className="bank sound-switch">
			<button
				type="button"
				className="key"
				aria-pressed={on}
				aria-label={label}
				title={label}
				onClick={() => {
					setSoundOn(!on);
					playSound("key");
				}}
			>
				<SpeakerIcon on={on} />
			</button>
		</span>
	);
}
