import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ActionId, ActionsItem } from './schema';

/**
 * An action may return a translation key to flash on its button for a moment
 * (e.g. "Copied"), or a promise of one.
 */
// biome-ignore lint/suspicious/noConfusingVoidType: handlers that only dispatch return nothing.
export type ActionHandler = () => string | void | Promise<string | void>;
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

  const setLabel = (id: ActionId, key: string | undefined) => setLabels((l) => ({ ...l, [id]: key }));

  const run = async (id: ActionId, busyKey?: string) => {
    if (busyKey) setLabel(id, busyKey);
    try {
      const msg = await handlers[id]();
      setLabel(id, msg || undefined);
      if (msg) timers.current.push(setTimeout(() => setLabel(id, undefined), FLASH_MS));
    } catch {
      setLabel(id, undefined);
    }
  };

  return (
    <div className="buttons">
      {item.actions.map(({ id, primary, busyKey }) => (
        <button
          key={id}
          type="button"
          className={primary ? 'btn primary' : 'btn'}
          onClick={() => void run(id, busyKey)}
        >
          {t(labels[id] ?? `actions.${id}`)}
        </button>
      ))}
    </div>
  );
}
