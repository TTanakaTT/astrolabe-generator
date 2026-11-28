import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { AstrolabeCanvas } from './components/AstrolabeCanvas';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { ControlPanel } from './components/panel/ControlPanel';
import type { ActionHandlers } from './components/panel/ActionButtons';
import { Readout } from './components/Readout';
import { ViewTabs } from './components/ViewTabs';
import { printDrawing, savePng, saveSvg } from './export/exporters';
import { useDocumentMeta } from './hooks/useDocumentMeta';
import { useScene } from './hooks/useScene';
import { currentLanguage } from './i18n';
import { computeSun, effectiveObliquity, reteAngle } from './state/derive';
import { writeHash } from './state/hash';
import { useAstrolabeState } from './state/useAstrolabeState';

export function App() {
  const { t, i18n } = useTranslation();
  useDocumentMeta();

  const [state, dispatch] = useAstrolabeState();
  const sun = useMemo(() => computeSun(state), [state]);
  const chartLang = state.chartLang === 'auto' ? currentLanguage(i18n.resolvedLanguage) : state.chartLang;
  const scene = useScene(state, chartLang, sun);
  const rotation = { rete: reteAngle(state), rule: state.ruleAngle };
  const svgLabel = t('app.svgLabel');

  let dragTarget: 'rete' | 'rule' | null = null;
  if (state.view === 'front') {
    if (state.drag === 'rete' && state.rete) dragTarget = 'rete';
    if (state.drag === 'rule' && state.rule) dragTarget = 'rule';
  } else if (state.view === 'rete' && state.drag === 'rete') {
    dragTarget = 'rete';
  }

  const actions: ActionHandlers = {
    now: () => dispatch({ type: 'now' }),
    svg: () => saveSvg(state, scene, rotation, svgLabel),
    png: async () => {
      try {
        await savePng(state, scene, rotation);
      } catch {
        alert(t('messages.pngFailed'));
      }
    },
    print: () => printDrawing(state),
    link: async () => {
      writeHash(state);
      if (!navigator.clipboard) return 'messages.copyManual';
      try {
        await navigator.clipboard.writeText(location.href);
        return 'messages.copied';
      } catch {
        return 'messages.copyFailed';
      }
    },
    reset: () => dispatch({ type: 'reset' }),
  };

  return (
    <div className="app">
      <section className="stage" aria-label={t('app.drawing')}>
        <ViewTabs view={state.view} onChange={(view) => dispatch({ type: 'set', key: 'view', value: view })} />
        <AstrolabeCanvas
          scene={scene}
          rotation={rotation}
          ariaLabel={svgLabel}
          dragTarget={dragTarget}
          onRotate={(target, delta) => dispatch({ type: target === 'rete' ? 'rotateRete' : 'rotateRule', delta })}
        />
        <Readout lst={state.lst} eps={effectiveObliquity(state)} sun={sun} />
      </section>
      <aside className="panel">
        <header className="masthead">
          <LanguageSwitcher />
          <h1>{t('app.title')}</h1>
          <p>{t('app.lead')}</p>
        </header>
        <ControlPanel
          state={state}
          sun={sun}
          onChange={(key, value) => dispatch({ type: 'set', key, value })}
          actions={actions}
        />
        <p className="colophon">{t('app.colophon')}</p>
      </aside>
    </div>
  );
}
