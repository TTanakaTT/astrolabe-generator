import { useTranslation } from 'react-i18next';
import type { View } from '../state/types';

const VIEWS: readonly View[] = ['front', 'plate', 'rete', 'back'];

interface Props {
  view: View;
  onChange: (view: View) => void;
}

export function ViewTabs({ view, onChange }: Props) {
  const { t } = useTranslation();
  return (
    <nav className="views" aria-label={t('views.label')}>
      {VIEWS.map((v) => (
        <button key={v} type="button" aria-pressed={v === view} onClick={() => onChange(v)}>
          {t(`views.${v}`)}
        </button>
      ))}
    </nav>
  );
}
