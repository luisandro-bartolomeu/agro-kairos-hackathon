import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../../i18n/I18nContext.jsx';
import { buildReportText, copyReport, printReport, shareReport } from '../../utils/report.js';

export default function ReportActions({ selection, evaluation, advisory }) {
  const { t, lang } = useI18n();
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const text = useMemo(
    () => buildReportText({ selection, evaluation, advisory, t, lang }),
    [selection, evaluation, advisory, t, lang],
  );

  useEffect(() => {
    if (!feedback) return undefined;
    const id = setTimeout(() => setFeedback(null), 4000);
    return () => clearTimeout(id);
  }, [feedback]);

  const copy = async () => {
    try {
      const ok = await copyReport(text);
      setFeedback(ok ? { kind: 'ok', msg: t('report.copied') } : { kind: 'error', msg: t('report.copyFailed') });
    } catch {
      setFeedback({ kind: 'error', msg: t('report.copyFailed') });
    }
  };

  const share = async () => {
    try {
      await shareReport({ title: t('report.title'), text });
    } catch {
      setFeedback({ kind: 'error', msg: t('report.copyFailed') });
    }
  };

  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="ak-btn ak-btn-secondary" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
            <path fill="currentColor" d="M6 2h9l5 5v15H6V2Zm8 1.5V8h4.5L14 3.5ZM8 12h10v1.5H8V12Zm0 3h10v1.5H8V15Zm0 3h7v1.5H8V18Z" />
          </svg>
          {t('report.button')}
        </button>
      </div>

      {open ? (
        <section className="rounded-xl border border-[var(--color-panel-border)] p-3" aria-label={t('report.title')}>
          <pre className="ak-mono max-h-72 overflow-auto text-xs whitespace-pre-wrap break-words">{text}</pre>
          <div className="ak-no-print mt-3 flex flex-wrap gap-2">
            <button type="button" className="ak-btn ak-btn-primary" onClick={copy}>
              {t('report.copy')}
            </button>
            <button type="button" className="ak-btn ak-btn-secondary" onClick={printReport}>
              {t('report.print')}
            </button>
            {canShare ? (
              <button type="button" className="ak-btn ak-btn-secondary" onClick={share}>
                {t('report.share')}
              </button>
            ) : null}
          </div>
        </section>
      ) : null}

      <p role="status" aria-live="polite" className={feedback?.kind === 'error' ? 'ak-field-error' : 'text-sm text-[var(--color-favoravel-text)]'}>
        {feedback?.msg ?? ''}
      </p>
    </div>
  );
}
