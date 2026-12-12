import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ProblemAlert, useI18n } from '../i18n/I18nContext.jsx';
import { SelectionFields, useExplorerSelection } from '../contexts/ExplorerSelectionContext.jsx';
import { evaluateAndAdvise, isAbortError } from '../services/api.js';
import { parseIsoDate } from '../utils/formatters.js';
import VerdictCard, { FallbackNotice } from '../components/consultation/VerdictCard.jsx';
import AudioSummaryButton from '../components/consultation/AudioSummaryButton.jsx';
import ReportActions from '../components/consultation/ReportActions.jsx';

function validate(selection, municipalities, t) {
  const errors = {};
  if (!selection.provincia) errors.provincia = t('common.required');
  if (!selection.municipio || !municipalities.some((m) => m.nome === selection.municipio)) errors.municipio = t('common.required');
  if (!selection.cultura) errors.cultura = t('common.required');
  if (!parseIsoDate(selection.data_consulta)) errors.data_consulta = t('common.required');
  return errors;
}

export default function ConsultationPage() {
  const { t, lang } = useI18n();
  const { selection, municipalities } = useExplorerSelection();
  const [errors, setErrors] = useState({});
  const [state, setState] = useState({ status: 'idle', result: null, error: null, request: null });
  const controllerRef = useRef(null);
  const resultRef = useRef(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const run = useCallback(
    async (request) => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      setState((prev) => ({ ...prev, status: 'loading', error: null, request }));
      try {
        const result = await evaluateAndAdvise(request, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setState({ status: 'ready', result, error: null, request });
        requestAnimationFrame(() => resultRef.current?.focus?.());
      } catch (error) {
        if (isAbortError(error) || controller.signal.aborted) return;
        setState({ status: 'error', result: null, error, request });
      }
    },
    [],
  );

  const onSubmit = (event) => {
    event.preventDefault();
    const nextErrors = validate(selection, municipalities, t);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    run({ ...selection, lang });
  };

  const retry = () => {
    if (state.request) run({ ...state.request, lang });
  };

  const { evaluation, advisory } = state.result ?? {};
  const request = state.request;
  const reportSelection = useMemo(() => request ?? selection, [request, selection]);

  return (
    <div className="ak-container flex flex-col gap-6 py-8 sm:py-12">
      <header className="flex flex-col gap-2">
        <p className="ak-eyebrow">/consulta</p>
        <h1 className="text-3xl font-bold sm:text-4xl">{t('consult.title')}</h1>
        <p className="ak-muted">{t('consult.lead')}</p>
      </header>

      <form noValidate onSubmit={onSubmit} className="ak-panel flex flex-col gap-4 p-4 sm:p-5">
        <SelectionFields errors={errors} disabled={state.status === 'loading'} />
        <div className="flex justify-end">
          <button type="submit" className="ak-btn ak-btn-primary w-full sm:w-auto" disabled={state.status === 'loading'}>
            {state.status === 'loading' ? t('consult.submitting') : t('consult.submit')}
          </button>
        </div>
      </form>

      <section aria-live="polite" aria-busy={state.status === 'loading'} className="flex flex-col gap-4">
        {state.status === 'idle' ? (
          <p className="rounded-xl border border-dashed border-[var(--color-panel-border)] p-6 text-center">{t('consult.empty')}</p>
        ) : null}

        {state.status === 'loading' ? (
          <div className="ak-panel flex flex-col gap-3 p-6" aria-label={t('common.loading')}>
            <div className="ak-skeleton h-8 w-48" />
            <div className="ak-skeleton h-24" />
            <div className="ak-skeleton h-16" />
          </div>
        ) : null}

        {state.status === 'error' ? <ProblemAlert error={state.error} onRetry={retry} /> : null}

        {state.status === 'ready' && evaluation ? (
          <div ref={resultRef} tabIndex={-1} className="flex flex-col gap-4 outline-none">
            <FallbackNotice
              weather={Boolean(evaluation.is_fallback_weather || advisory?.is_fallback_weather)}
              synthesis={advisory?.fonte_sintese === 'local'}
            />
            <VerdictCard evaluation={evaluation} advisory={advisory} />
            <div className="ak-panel grid gap-6 p-4 sm:grid-cols-2 sm:p-6">
              <AudioSummaryButton request={{ ...request, lang }} />
              <ReportActions selection={reportSelection} evaluation={evaluation} advisory={advisory} />
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
