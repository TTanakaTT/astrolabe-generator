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

/** Mirror axis with two half-shapes; the filled half marks the face shown. */
function FlipIcon() {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true" className="icon">
			<path d="M12 2.5v19" strokeDasharray="2 2.2" />
			<path className="flip-front" d="M9.5 6v12.5H3z" />
			<path className="flip-back" d="M14.5 6v12.5H21z" />
		</svg>
	);
}

/** A plate and a rete that slide apart when the rete is taken off. */
function SeparateIcon() {
	return (
		<svg viewBox="0 0 24 24" aria-hidden="true" className="icon">
			<g className="sep-plate">
				<circle cx="12" cy="12" r="8" />
				<path d="M12 4.5v15M4.5 12h15" className="thin" />
			</g>
			<g className="sep-rete">
				<circle cx="12" cy="12" r="4.6" />
				<circle cx="12" cy="9.6" r="1.1" className="dot" />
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

/** Round buttons laid over the drawing. */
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
	const separateLabel = t("stage.separate");
	const expandLabel = t(expanded ? "stage.exitFullscreen" : "stage.fullscreen");
	const separateShown = view === "front";

	return (
		<>
			<div className="stage-tools stage-tools-start">
				<button
					type="button"
					className="push tool tool-expand"
					aria-pressed={expanded}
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
					className="push tool tool-flip"
					data-face={view}
					aria-label={flipLabel}
					title={flipLabel}
					onClick={onFlip}
				>
					<FlipIcon />
				</button>
				<button
					type="button"
					className="push tool tool-separate"
					data-shown={separateShown}
					inert={!separateShown}
					aria-hidden={!separateShown}
					aria-pressed={separated}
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
