import type { CSSProperties, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { clamp } from "../../astro/math";
import type { AstrolabeState, StateKey, SunPosition } from "../../state/types";
import { markSwitch } from "../haptics";
import { datePart, timePart, withDate, withTime } from "./datetime";
import { FixedInput } from "./FixedInput";
import { DATE_FORM, TIME_FORM } from "./fixedFormat";
import { LockIcon, tugAtSwitch } from "./lock";
import { NumberInput, SignedNumberInput } from "./NumberInput";
import { scaleTicks } from "./scale";
import type { Field } from "./schema";

interface Props {
	field: Field;
	state: AstrolabeState;
	sun: SunPosition | null;
	onChange: (key: StateKey, value: AstrolabeState[StateKey]) => void;
	/** Bring the date back to the present moment and follow it. */
	onNow: () => void;
}

interface SwitchProps {
	id: string;
	label: ReactNode;
	checked: boolean;
	/** Holds another control's value: shown with a padlock. */
	locks?: boolean;
	onChange: (checked: boolean) => void;
}

/**
 * A slide switch with its words beside it. Only the switch takes a click,
 * not the words.
 */
function Switch({ id, label, checked, locks, onChange }: SwitchProps) {
	return (
		<div className={locks ? "row check locks" : "row check"}>
			<input
				type="checkbox"
				ref={markSwitch}
				id={id}
				checked={checked}
				aria-labelledby={`${id}-label`}
				onChange={(e) => onChange(e.target.checked)}
			/>
			<span id={`${id}-label`}>
				{label}
				{locks && <LockIcon shut={checked} />}
			</span>
		</div>
	);
}

/**
 * A single labelled control generated from the panel schema. No control is
 * ever disabled: one whose value a switch holds has that switch between its
 * name and itself, shows the value held, stays put when moved, and tugs at
 * the switch instead.
 */
export function Control({ field, state, sun, onChange, onNow }: Props) {
	const { t } = useTranslation();
	const { key } = field;
	const id = `c-${key}`;
	const value = state[key];
	const lock = field.lock;
	const locked = lock?.on(state, sun) ?? false;
	const tug = () => {
		if (lock) tugAtSwitch(`c-${lock.by}`);
	};
	const labelText = t(`controls.${key}.label`);
	const label = field.note ? (
		<>
			{labelText}
			<small className="note-inline">{t(`controls.${key}.note`)}</small>
		</>
	) : (
		labelText
	);
	const hint = field.hint ? (
		<span className="hint">{t(`controls.${key}.hint`)}</span>
	) : null;
	const set = (v: AstrolabeState[StateKey]) => onChange(key, v);
	const lockSwitch = lock && (
		<Switch
			id={`c-${lock.by}`}
			label={t(`controls.${lock.by}.label`)}
			checked={Boolean(state[lock.by])}
			locks
			onChange={(v) => onChange(lock.by, v)}
		/>
	);

	switch (field.type) {
		case "slider": {
			const num = locked && lock ? lock.value(state, sun) : (value as number);
			const unit =
				field.unit && field.unit !== "mag" ? t(`units.${field.unit}`) : "";
			const ticks = scaleTicks(field.min, field.max, field.major, field.minor);
			return (
				<div className="row slider">
					<label htmlFor={id}>{label}</label>
					{lockSwitch}
					<input
						type="range"
						id={id}
						min={field.min}
						max={field.max}
						step={field.step}
						value={num}
						aria-readonly={locked || undefined}
						onPointerDown={(e) => {
							if (!locked) return;
							// Held: the cap is not to be dragged.
							e.preventDefault();
							tug();
						}}
						aria-valuetext={`${+num.toFixed(2)}${field.unit ? t(`units.${field.unit}`) : ""}`}
						onChange={(e) => {
							if (locked) return tug();
							const v = parseFloat(e.target.value);
							if (Number.isFinite(v)) set(clamp(v, field.min, field.max));
						}}
					/>
					<div className="scale" aria-hidden="true">
						{ticks.map((tick) => (
							<span
								key={tick.value}
								className={tick.major ? "tick major" : "tick"}
								style={{ left: `${tick.at * 100}%` }}
							>
								{tick.major && (
									<span className="tick-label">{`${tick.value}${unit}`}</span>
								)}
							</span>
						))}
					</div>
					{hint}
				</div>
			);
		}
		case "number":
			return (
				<div className={lock ? "row number held" : "row number"}>
					<label htmlFor={id}>{label}</label>
					{lockSwitch}
					<span className="num">
						{field.signs ? (
							<SignedNumberInput
								id={id}
								value={value as number}
								max={field.max}
								step={field.step}
								signs={{
									pos: t(`controls.${key}.signs.pos`),
									neg: t(`controls.${key}.signs.neg`),
									label: t(`controls.${key}.signs.label`),
								}}
								onCommit={set}
							/>
						) : (
							<NumberInput
								id={id}
								value={
									locked && lock ? lock.value(state, sun) : (value as number)
								}
								min={field.min}
								max={field.max}
								step={field.step}
								onLocked={locked ? tug : undefined}
								onCommit={set}
							/>
						)}
						<span className="unit">
							{field.unit ? t(`units.${field.unit}`) : ""}
						</span>
					</span>
					{hint}
				</div>
			);
		case "choice": {
			const optionLabel = (v: string | number) =>
				field.optionKey
					? t(field.optionKey(v))
					: t(`controls.${key}.options.${v}`, {
							defaultValue: field.degreeOptions ? `${v}°` : String(v),
						});
			const cols = { "--cols": field.columns ?? field.options.length };
			const caption = (v: string | number) =>
				field.captions
					? t(`controls.${key}.captions.${v}`, { defaultValue: "" })
					: "";
			return (
				<div className="row choice">
					<span className="lab" id={`${id}-label`}>
						{label}
					</span>
					<div
						className="bank chips"
						style={cols as CSSProperties}
						role="radiogroup"
						aria-labelledby={`${id}-label`}
					>
						{field.options.map((v) => (
							<label key={v} className="key chip" data-checked={v === value}>
								<input
									type="radio"
									name={id}
									value={String(v)}
									checked={v === value}
									aria-describedby={
										caption(v) ? `${id}-caption-${v}` : undefined
									}
									onChange={() => set(v)}
								/>
								{optionLabel(v)}
							</label>
						))}
					</div>
					{field.captions && (
						<div className="captions" style={cols as CSSProperties}>
							{field.options.map((v) => (
								<span key={v} id={`${id}-caption-${v}`}>
									{caption(v)}
								</span>
							))}
						</div>
					)}
					{hint}
				</div>
			);
		}
		case "check":
			return (
				<>
					<Switch
						id={id}
						label={label}
						checked={Boolean(value)}
						onChange={set}
					/>
					{field.hint && (
						<span className="hint check-hint">{t(`controls.${key}.hint`)}</span>
					)}
				</>
			);
		case "datetime": {
			// The date, and below it the time with the button for now.
			const commit = (next: string | null) => {
				if (next) set(next);
			};
			return (
				<>
					<div className="row datetime">
						<label htmlFor={id}>{label}</label>
						<FixedInput
							id={id}
							value={datePart(value as string)}
							form={DATE_FORM}
							picker={{ type: "date", label: t(`controls.${key}.pickDate`) }}
							onCommit={(v) => commit(withDate(value as string, v))}
						/>
					</div>
					<div className="row datetime">
						<label htmlFor={`${id}-time`}>{t(`controls.${key}.time`)}</label>
						<FixedInput
							id={`${id}-time`}
							value={timePart(value as string)}
							form={TIME_FORM}
							picker={{ type: "time", label: t(`controls.${key}.pickTime`) }}
							onCommit={(v) => commit(withTime(value as string, v))}
						/>
						<button type="button" className="push btn" onClick={onNow}>
							{t("actions.now")}
						</button>
					</div>
					{hint}
				</>
			);
		}
	}
}
