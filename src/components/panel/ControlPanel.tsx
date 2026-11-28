import { useTranslation } from 'react-i18next';
import type { AstrolabeState, StateKey, SunPosition, View } from '../../state/types';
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
      default:
        return <Control key={item.key} field={item} state={state} sun={sun} onChange={onChange} />;
    }
  };

  const showView = (view: View) => onChange('view', view);

  const renderSection = (section: PanelSection) => {
    const title = t(`sections.${section.id}.title`);
    return (
      <details
        key={section.id}
        open={section.open}
        className={[section.story && 'story', section.step !== undefined && 'stepped'].filter(Boolean).join(' ') || undefined}
      >
        <summary>
          <span className="sum-text">
            <span className="sum-title">
              {section.step !== undefined && <span className="step-no">{section.step}</span>}
              {title}
            </span>
            {section.story && <span className="sum-parts">{t(`sections.${section.id}.parts`)}</span>}
          </span>
        </summary>
        <div className="sec">
          {section.story && (
            <div className="narrative">
              <p>{t(`sections.${section.id}.story`)}</p>
              {section.view && (
                <button
                  type="button"
                  className="view-link"
                  aria-pressed={state.view === section.view}
                  onClick={() => showView(section.view!)}
                >
                  {t('panel.showView', { face: t(`views.${section.view}`) })}
                </button>
              )}
            </div>
          )}
          {section.items.map(renderItem)}
        </div>
      </details>
    );
  };

  const renderGroup = (group: PanelGroup) => (
    <section key={group.id} className={`group group-${group.kind}`}>
      {group.kind !== 'plain' && (
        <header className="group-head">
          <h2>{t(`groups.${group.id}.title`)}</h2>
          <p>{t(`groups.${group.id}.lead`)}</p>
        </header>
      )}
      {group.sections.map(renderSection)}
    </section>
  );

  return <div className="controls">{PANEL.map(renderGroup)}</div>;
}
