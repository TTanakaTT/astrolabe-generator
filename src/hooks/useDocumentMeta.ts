import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { APP_NAME } from '../appName';

/** Keep the document language, title and description in sync with the interface language. */
export function useDocumentMeta(): void {
  const { t, i18n } = useTranslation();
  const lang = i18n.resolvedLanguage ?? 'en';
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = APP_NAME;
    document.querySelector('meta[name="description"]')?.setAttribute('content', t('app.description'));
  }, [lang, t]);
}
