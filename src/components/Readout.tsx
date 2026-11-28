import { useTranslation } from 'react-i18next';
import { norm360 } from '../astro/math';
import type { SunPosition } from '../state/types';

interface Props {
  /** Local sidereal time in hours. */
  lst: number;
  eps: number;
  sun: SunPosition | null;
}

export function Readout({ lst, eps, sun }: Props) {
  const { t } = useTranslation();

  const formatHM = (hours: number) => {
    const total = Math.round((norm360(hours * 15) / 15) * 60) % 1440;
    return t('format.hm', { h: Math.floor(total / 60), m: String(total % 60).padStart(2, '0') });
  };

  const items: [string, string][] = [
    [t('readout.lst'), formatHM(lst)],
    [t('readout.eps'), `${eps.toFixed(2)}°`],
  ];
  if (sun) {
    items.push([t('readout.sunLon'), `${sun.lam.toFixed(1)}°`]);
    items.push([t('readout.solarTime'), formatHM((lst * 15 - sun.ra) / 15 + 12)]);
  }

  return (
    <p className="readout" aria-live="polite">
      {items.map(([label, value]) => (
        <span key={label}>
          {label} <b>{value}</b>
        </span>
      ))}
    </p>
  );
}
