import { useTranslation } from 'react-i18next';
import type { AstrolabeState, StateKey, SunPosition } from '../../state/types';
import { ActionButtons, type ActionHandlers } from './ActionButtons';
import { Control } from './Control';
import { PANEL, type PanelGroup, type PanelItem, type PanelSection } from './schema';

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
      case 'subhead':
        return (
          <h3 key={`subhead-${item.id}`} className="subhead">
            {t(`subheads.${item.id}.title`)}
            <span>{t(`subheads.${item.id}.role`)}</span>
          </h3>
        );
      default:
        return <Control key={item.key} field={item} state={state} sun={sun} onChange={onChange} />;
    }
  };

  const renderSection = (section: PanelSection) => (
    <details key={section.id} open={section.open}>
      <summary>
        <span className="sum-text">
          {t(`sections.${section.id}.title`)}
          {section.sub && <span className="sum-sub">{t(`sections.${section.id}.sub`)}</span>}
        </span>
      </summary>
      <div className="sec">{section.items.map(renderItem)}</div>
    </details>
  );

  const renderGroup = (group: PanelGroup) => (
    <section key={group.id} className={group.compact ? 'group compact' : 'group'}>
      {group.heading && <h2 className="group-head">{t(`groups.${group.id}`)}</h2>}
      {group.sections.map(renderSection)}
    </section>
  );

  return <div className="controls">{PANEL.map(renderGroup)}</div>;
}
