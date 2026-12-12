import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_LANG, normalizeLang, translate, translations } from './translations.js';
import { ApiProblemError } from '../services/api.js';

const STORAGE_KEY = 'agrokairos.lang';

const I18nContext = createContext(null);

function initialLang() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) return normalizeLang(stored);
  } catch {
    return DEFAULT_LANG;
  }
  return DEFAULT_LANG;
}

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(initialLang);

  const setLang = useCallback((next) => {
    const value = normalizeLang(next);
    setLangState(value);
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch {
      /* armazenamento indisponível */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = translations[lang].meta.htmlLang;
    document.title = translations[lang].meta.title;
  }, [lang]);

  const t = useCallback((key, vars) => translate(lang, key, vars), [lang]);

  const value = useMemo(
    () => ({ lang, setLang, t, speechLang: translations[lang].meta.speechLang }),
    [lang, setLang, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n deve ser usado dentro de <I18nProvider>.');
  return ctx;
}

export function describeError(error, t) {
  if (!(error instanceof ApiProblemError)) return { message: t('errors.generic'), recoverable: true };
  if (error.isNetwork) return { message: t('errors.network'), recoverable: true };
  if (error.isTimeout) return { message: t('errors.timeout'), recoverable: true };
  if (error.status === 429) {
    return {
      message: error.retryAfter != null ? t('errors.rateLimited', { seconds: error.retryAfter }) : t('errors.rateLimitedNoWait'),
      recoverable: true,
      retryAfter: error.retryAfter,
    };
  }
  if (error.status === 422 || error.status === 400) return { message: error.detail || t('errors.validation'), recoverable: false };
  if (error.status === 404) return { message: error.detail || t('errors.notFound'), recoverable: false };
  if (error.status === 413) return { message: error.detail || t('errors.payloadTooLarge'), recoverable: false };
  if (error.status >= 500) return { message: t('errors.server'), recoverable: true };
  return { message: error.detail || t('errors.generic'), recoverable: true };
}

export function ProblemAlert({ error, onRetry, className = '' }) {
  const { t } = useI18n();
  if (!error) return null;
  const { message, recoverable } = describeError(error, t);
  const reference = error instanceof ApiProblemError ? error.correlationId : '';
  return (
    <div role="alert" className={`ak-alert ak-alert-error ${className}`}>
      <svg aria-hidden="true" viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-desfavoravel-text)]">
        <path fill="currentColor" d="M12 2 1 21h22L12 2Zm0 6 .01 7h-.02L12 8Zm0 9.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Z" />
      </svg>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{t('errors.title')}</p>
        <p className="mt-1 break-words">{message}</p>
        {reference ? (
          <p className="ak-muted ak-mono mt-1 text-xs break-all">
            {t('errors.reference')}: {reference}
          </p>
        ) : null}
        {recoverable && onRetry ? (
          <button type="button" className="ak-btn ak-btn-secondary mt-3" onClick={onRetry}>
            {t('common.retry')}
          </button>
        ) : null}
      </div>
    </div>
  );
}
