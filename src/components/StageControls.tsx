import { useTranslation } from "react-i18next";
import { playSound } from "../sound/sound";
import type { View } from "../state/types";

interface Props {
	view: View;
	separated: boolean;
	expanded: boolean;
	onFlip: () => void;
	onSeparate: () => void;
	onExpand: () => void;
}

/**
 * One arrow going round a flattened loop, as for turning something over; the
 * loop is squashed so that it does not read as "reload". The icon mirrors
 * itself when the face changes, so the arrow turns the other way to go back.
 */
function FlipIcon() {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true" className="icon icon-bold">
			<path d="M14.3 6.7A9 5.5 0 1 1 7.5 7.2" />
			<path d="M4.4 6.1l3.1 1.1-1.6 2.8" />
		</svg>
	);
}

/**
 * Two discs with arrows saying what the button does: pointing apart while
 * the discs overlap, towards each other once they are apart.
 */
function SeparateIcon() {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true" className="icon">
			<circle className="sep-left" cx="9" cy="14.5" r="5" />
			<circle className="sep-right" cx="15" cy="14.5" r="5" />
			<path className="sep-arrow" d="M10 3.5H4.5M6.5 1.5l-2 2 2 2" />
			<path className="sep-arrow" d="M14 3.5h5.5M17.5 1.5l2 2-2 2" />
		</svg>
	);
}

function ExpandIcon({ expanded }: { expanded: boolean }) {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true" className="icon">
			<path
				d={
					expanded
						? "M9 3.5V9H3.5M20.5 9H15V3.5M15 20.5V15h5.5M3.5 15H9v5.5"
						: "M3.5 9V3.5H9M15 3.5h5.5V9M20.5 15v5.5H15M9 20.5H3.5V15"
				}
			/>
		</svg>
	);
}

/**
 * Flat buttons laid over the drawing. Their icons, labels and visibility
 * follow the state, so they are not drawn as keys that latch down.
 */
export function StageControls({
	view,
	separated,
	expanded,
	onFlip,
	onSeparate,
	onExpand,
}: Props) {
	const { t } = useTranslation();
	const flipLabel = t(view === "front" ? "stage.showBack" : "stage.showFront");
	const separateLabel = t(separated ? "stage.join" : "stage.separate");
	const expandLabel = t(expanded ? "stage.exitFullscreen" : "stage.fullscreen");
	const separateShown = view === "front";

	return (
		<>
			<div className="stage-tools stage-tools-start">
				<button
					type="button"
					className="tool tool-expand"
					aria-label={expandLabel}
					title={expandLabel}
					onClick={() => {
						playSound("push");
						onExpand();
					}}
				>
					<ExpandIcon expanded={expanded} />
				</button>
			</div>
			<div className="stage-tools stage-tools-end">
				<button
					type="button"
					className="tool tool-flip"
					data-face={view}
					aria-label={flipLabel}
					title={flipLabel}
					onClick={() => {
						playSound("flip");
						onFlip();
					}}
				>
					<FlipIcon />
				</button>
				<button
					type="button"
					className="tool tool-separate"
					data-shown={separateShown}
					data-apart={separated}
					inert={!separateShown}
					aria-hidden={!separateShown}
					aria-label={separateLabel}
					title={separateLabel}
					onClick={() => {
						playSound(separated ? "join" : "separate");
						onSeparate();
					}}
				>
					<SeparateIcon />
				</button>
			</div>
		</>
	);
}
