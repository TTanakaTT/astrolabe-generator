import { type CSSProperties, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { playSound } from "../../sound/sound";
import type { ActionId, ActionsItem } from "./schema";

/**
 * An action may return a translation key to flash on its button for a moment,
 * or a promise of one.
 */
export type ActionHandler = () =>
	| string
	| undefined
	| Promise<string | undefined>;
export type ActionHandlers = Record<ActionId, ActionHandler>;

const FLASH_MS = 1600;

interface Props {
	item: ActionsItem;
	handlers: ActionHandlers;
}

export function ActionButtons({ item, handlers }: Props) {
	const { t } = useTranslation();
	const [labels, setLabels] = useState<Partial<Record<ActionId, string>>>({});
	const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

	useEffect(() => () => timers.current.forEach(clearTimeout), []);

	const setLabel = (id: ActionId, key: string | undefined) =>
		setLabels((l) => ({ ...l, [id]: key }));

	const run = async (id: ActionId, busyKey?: string) => {
		playSound("push");
		if (busyKey) setLabel(id, busyKey);
		try {
			const msg = await handlers[id]();
			setLabel(id, msg || undefined);
			if (msg)
				timers.current.push(
					setTimeout(() => setLabel(id, undefined), FLASH_MS),
				);
		} catch {
			setLabel(id, undefined);
		}
	};

	return (
		<div
			className="buttons"
			style={{ "--cols": item.actions.length } as CSSProperties}
		>
			{item.actions.map(({ id, busyKey }) => (
				<button
					key={id}
					type="button"
					className="push btn"
					onClick={() => void run(id, busyKey)}
				>
					{t(labels[id] ?? `actions.${id}`)}
				</button>
			))}
		</div>
	);
}
