import { useTranslation } from "react-i18next";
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
 * A plate seen edge-on with an arrow turning it over. The icon mirrors itself
 * when the face changes, passing through edge-on as it does.
 */
function FlipIcon() {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true" className="icon">
			<ellipse cx="12" cy="11.5" rx="4.5" ry="9" />
			<path d="M12 2.5v18" className="thin" />
			<path d="M3.3 11A10 4 0 1 0 22 13" />
			<path d="M19.9 15.1l2.1-2.1 2.1 2.1" />
		</svg>
	);
}

/**
 * A disc split in two, with arrows saying what the button does: pointing
 * apart while the halves are together, towards each other once they are apart.
 */
function SeparateIcon() {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true" className="icon">
			<path className="sep-left" d="M11 7.5a6 6 0 0 0 0 12z" />
			<path className="sep-right" d="M13 7.5a6 6 0 0 1 0 12z" />
			<g className="sep-arrow sep-arrow-left">
				<path d="M10 3.5H4.5M6.5 1.5l-2 2 2 2" />
			</g>
			<g className="sep-arrow sep-arrow-right">
				<path d="M14 3.5h5.5M17.5 1.5l2 2-2 2" />
			</g>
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
					onClick={onExpand}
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
					onClick={onFlip}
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
					onClick={onSeparate}
				>
					<SeparateIcon />
				</button>
			</div>
		</>
	);
}
