import { useCallback, useEffect, useId, useState } from 'react';
import { ProblemAlert, useI18n } from '../i18n/I18nContext.jsx';
import { SelectionFields, useExplorerSelection } from '../contexts/ExplorerSelectionContext.jsx';
import { isAbortError, optimalPlanting } from '../services/api.js';
import AgroCycleRing from '../components/explorer/AgroCycleRing.jsx';
import { formatDate, formatPercent, formatRange, formatScore } from '../utils/formatters.js';

function frequencyText(risk, t) {
  if (!risk) return '—';
  if (typeof risk.frequencia_historica === 'string' && risk.frequencia_historica) return risk.frequencia_historica;
  const n = risk.eventos ?? risk.frequencia_historica?.ocorrencias;
  const total = risk.epocas ?? risk.frequencia_historica?.total_epocas;
  if (Number.isFinite(n) && Number.isFinite(total)) return t('cycle.epochs', { n, total });
  return risk.frequencia_historica?.texto ?? '—';
}

export default function CycleExplorerPage() {
  const { t, lang } = useI18n();
  const { selection } = useExplorerSelection();
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [reloadKey, setReloadKey] = useState(0);
  const riskId = useId();
  const { provincia, municipio, cultura, data_consulta } = selection;

  useEffect(() => {
    if (!data_consulta || !municipio) return undefined;
    const controller = new AbortController();
    setState((prev) => ({ ...prev, status: 'loading', error: null }));
    optimalPlanting({ provincia, cultura, municipio, data_consulta, lang }, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setState({ status: 'ready', data, error: null });
      })
      .catch((error) => {
        if (isAbortError(error) || controller.signal.aborted) return;
        setState((prev) => ({ ...prev, status: 'error', error }));
      });
    return () => controller.abort();
  }, [provincia, municipio, cultura, data_consulta, lang, reloadKey]);

  const retry = useCallback(() => setReloadKey((k) => k + 1), []);
  const data = state.data;
  const win = data?.janela_recomendada;
  const risk = data?.risco_falsa_partida;
  const current = data?.avaliacao_atual;
  const riskTone = risk ? (risk.probabilidade_pct >= 30 ? 'desfavoravel' : risk.probabilidade_pct >= 10 ? 'aguardar' : 'favoravel') : null;

  return (
    <div className="ak-container flex flex-col gap-6 py-8 sm:py-12">
      <header className="flex flex-col gap-2">
        <p className="ak-eyebrow">/ciclo</p>
        <h1 className="text-3xl font-bold sm:text-4xl">{t('cycle.title')}</h1>
        <p className="ak-muted">{t('cycle.lead')}</p>
      </header>

      <section className="ak-panel p-4 sm:p-5" aria-label={t('common.province')}>
        <SelectionFields />
      </section>

      {state.status === 'error' ? <ProblemAlert error={state.error} onRetry={retry} /> : null}

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className="ak-panel p-4 sm:p-6" aria-busy={state.status === 'loading'}>
          <h2 className="mb-4 text-xl font-semibold">{t('cycle.weeks')}</h2>
          {data?.ciclo_anual_52s?.length ? (
            <AgroCycleRing weeks={data.ciclo_anual_52s} months={data.ciclo_mensal_12m ?? []} window={win} currentWeek={data.semana_atual} />
          ) : (
            <div className="ak-skeleton mx-auto aspect-square w-full max-w-[420px] rounded-full" aria-hidden="true" />
          )}
        </section>

        <div className="flex flex-col gap-6">
          <section className="ak-panel p-4 sm:p-6">
            <p className="ak-eyebrow">{t('cycle.window')}</p>
            {win ? (
              <>
                <p className="mt-2 text-2xl font-semibold">
                  {formatDate(win.data_inicio ?? win.inicio, lang, { day: 'numeric', month: 'short' })} –{' '}
                  {formatDate(win.data_fim ?? win.fim, lang, { day: 'numeric', month: 'short' })}
                </p>
                <p className="ak-mono ak-muted mt-1 text-sm">
                  {t('cycle.week')} {win.semana_inicio}–{win.semana_fim}
                </p>
                {win.descricao ? <p className="mt-3 text-sm">{win.descricao}</p> : null}
              </>
            ) : (
              <div className="ak-skeleton mt-3 h-16" aria-hidden="true" />
            )}
          </section>

          <section aria-labelledby={riskId} className="ak-panel p-4 sm:p-6">
            <h2 id={riskId} className="text-xl font-semibold">
              {t('cycle.falseStartTitle')}
            </h2>
            <p className="ak-muted text-sm">
              {provincia} · NASA GPM IMERG 2000–2024
            </p>
            {risk ? (
              <dl className="mt-4 grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <dt className="ak-muted text-xs">{t('cycle.probability')}</dt>
                  <dd className={`ak-mono text-4xl font-bold ak-status-${riskTone} bg-transparent`}>{formatPercent(risk.probabilidade_pct)}</dd>
                </div>
                <div>
                  <dt className="ak-muted text-xs">{t('cycle.history')}</dt>
                  <dd className="font-semibold">{frequencyText(risk, t)}</dd>
                </div>
                <div>
                  <dt className="ak-muted text-xs">{t('cycle.interval')}</dt>
                  <dd className="ak-mono font-semibold">IC90 {formatRange(risk.ic90_pct)}</dd>
                </div>
              </dl>
            ) : (
              <div className="ak-skeleton mt-4 h-24" aria-hidden="true" />
            )}
          </section>

          {current?.status ? (
            <section className="ak-panel p-4 sm:p-6">
              <p className="ak-eyebrow">{t('cycle.current')}</p>
              <p className="mt-2 flex flex-wrap items-center gap-3">
                <span className={`ak-badge ak-status-${current.status.toLowerCase()}`}>{t(`status.${current.status}`)}</span>
                <span className="ak-mono text-lg font-semibold">{formatScore(current.score_confianca)}</span>
              </p>
              <a href="/consulta" className="ak-btn ak-btn-secondary mt-4">
                {t('nav.consult')} →
              </a>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
