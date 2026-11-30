import type { CSSProperties } from "react";

/** Degrees between neighbouring labels round the drum. */
const STEP_DEG = 24;

export interface DrumOption {
	value: string;
	label: string;
}

interface Props {
	id: string;
	value: string;
	options: readonly DrumOption[];
	disabled?: boolean;
	onChange: (value: string) => void;
}

/**
 * A drum turning in a window, like the drum of a mechanical counter: the
 * labels sit round a cylinder, the one on show faces the window and its
 * neighbours curve away above and below. Choosing a value turns the drum to
 * it.
 *
 * The drum is only a picture. A native select lies over it, unseen, and takes
 * the clicks, taps and keys, so a phone opens its own picker for it.
 */
export function Drum({ id, value, options, disabled, onChange }: Props) {
	const index = Math.max(
		0,
		options.findIndex((o) => o.value === value),
	);
	return (
		<span className="drum" data-disabled={disabled}>
			<span className="drum-face" aria-hidden="true">
				<span
					className="drum-cylinder"
					style={{ "--turn": `${index * STEP_DEG}deg` } as CSSProperties}
				>
					{options.map((o, i) => (
						<span
							key={o.value}
							className="drum-label"
							data-current={i === index}
							style={{ "--at": `${-i * STEP_DEG}deg` } as CSSProperties}
						>
							{o.label}
						</span>
					))}
				</span>
			</span>
			<select
				id={id}
				value={value}
				disabled={disabled}
				onChange={(e) => onChange(e.target.value)}
			>
				{options.map((o) => (
					<option key={o.value} value={o.value}>
						{o.label}
					</option>
				))}
			</select>
		</span>
	);
}
