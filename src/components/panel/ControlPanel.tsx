import { useTranslation } from 'react-i18next';
import type { AstrolabeState, StateKey, SunPosition } from '../../state/types';
import { ActionButtons, type ActionHandlers } from './ActionButtons';
import { Control } from './Control';
import { PANEL, type PanelItem } from './schema';

interface Props {
  state: AstrolabeState;
  sun: SunPosition | null;
  onChange: (key: StateKey, value: AstrolabeState[StateKey]) => void;
  actions: ActionHandlers;
}

export function ControlPanel({ state, sun, onChange, actions }: Props) {
  const { t } = useTranslation();

  const renderItem = (item: PanelItem, index: number) => {
    switch (item.type) {
      case 'actions':
        return <ActionButtons key={index} item={item} handlers={actions} />;
      case 'note':
        return (
          <p key={index} className="note">
            {t(item.textKey)}
          </p>
        );
      default:
        return <Control key={item.key} field={item} state={state} sun={sun} onChange={onChange} />;
    }
  };

  return (
    <div>
      {PANEL.map((section) => (
        <details key={section.id} open={section.open}>
          <summary>{t(`sections.${section.id}`)}</summary>
          <div className="sec">{section.items.map(renderItem)}</div>
        </details>
      ))}
    </div>
  );
}
