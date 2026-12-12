import { useCallback, useEffect, useMemo, useState } from 'react';
import { ProblemAlert, useI18n } from '../i18n/I18nContext.jsx';
import { SelectionFields, useExplorerSelection } from '../contexts/ExplorerSelectionContext.jsx';
import { isAbortError, mapOverview } from '../services/api.js';
import { findMunicipality } from '../config/catalogFallback.js';
import AngolaMapSvg from '../components/explorer/AngolaMapSvg.jsx';
import SatelliteInspectorModal from '../components/explorer/SatelliteInspectorModal.jsx';
import { formatMm, formatMoisture, formatScore } from '../utils/formatters.js';

export default function MapExplorerPage() {
  const { t, lang } = useI18n();
  const { selection, municipalities, setProvincia, setMunicipio } = useExplorerSelection();
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [reloadKey, setReloadKey] = useState(0);
  const [satelliteOpen, setSatelliteOpen] = useState(false);
  const { cultura, data_consulta, provincia } = selection;

  useEffect(() => {
    if (!data_consulta) return undefined;
    const controller = new AbortController();
    setState((prev) => ({ ...prev, status: 'loading', error: null }));
    mapOverview({ cultura, data_consulta, provincia, lang }, { signal: controller.signal })
      .then((data) => setState({ status: 'ready', data, error: null }))
      .catch((error) => {
        if (isAbortError(error) || controller.signal.aborted) return;
        setState((prev) => ({ ...prev, status: 'error', error }));
      });
    return () => controller.abort();
  }, [cultura, data_consulta, provincia, lang, reloadKey]);

  const retry = useCallback(() => setReloadKey((k) => k + 1), []);

  const municipality = useMemo(() => {
    const fromCatalog = municipalities.find((m) => m.nome === selection.municipio);
    const base = fromCatalog ?? findMunicipality(selection.municipio);
    return base ? { ...base, provincia: base.provincia ?? selection.provincia } : null;
  }, [municipalities, selection.municipio, selection.provincia]);

  const selectedInfo = state.data?.municipios?.find((m) => m.municipio === selection.municipio);

  return (
    <div className="ak-container flex flex-col gap-6 py-8 sm:py-12">
      <header className="flex flex-col gap-2">
        <p className="ak-eyebrow">/mapa</p>
        <h1 className="text-3xl font-bold sm:text-4xl">{t('map.title')}</h1>
        <p className="ak-muted">{t('map.lead')}</p>
      </header>

      <section className="ak-panel p-4 sm:p-5" aria-label={t('common.province')}>
        <SelectionFields />
      </section>

      {state.status === 'error' ? <ProblemAlert error={state.error} onRetry={retry} /> : null}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="ak-panel relative p-3 sm:p-4" aria-busy={state.status === 'loading'}>
          <AngolaMapSvg
            overview={state.data}
            selection={selection}
            onSelectProvince={setProvincia}
            onSelectMunicipality={setMunicipio}
          />
          {state.status === 'loading' ? (
            <p className="ak-muted absolute top-4 right-4 text-xs" role="status">
              {t('common.loading')}
            </p>
          ) : null}
        </section>

        <aside className="ak-panel flex flex-col gap-4 p-4 sm:p-5">
          <div>
            <p className="ak-eyebrow">{selection.provincia}</p>
            <h2 className="text-2xl font-semibold">{selection.municipio || '—'}</h2>
          </div>

          {selectedInfo ? (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <span className={`ak-badge ak-status-${selectedInfo.status.toLowerCase()}`}>{t(`status.${selectedInfo.status}`)}</span>
                <span className="ak-mono text-lg font-semibold">{formatScore(selectedInfo.score_confianca)}</span>
              </div>
              <dl className="grid grid-cols-1 gap-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="ak-muted">{t('metrics.recentRain')}</dt>
                  <dd className="ak-mono">{formatMm(selectedInfo.metricas?.chuva_acumulada_recente_mm)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="ak-muted">{t('metrics.rootMoisture')}</dt>
                  <dd className="ak-mono">{formatMoisture(selectedInfo.metricas?.humidade_solo_raiz)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="ak-muted">{t('metrics.forecast7d')}</dt>
                  <dd className="ak-mono">{formatMm(selectedInfo.metricas?.previsao_7dias_mm)}</dd>
                </div>
              </dl>
              {selectedInfo.is_fallback_weather ? (
                <p role="status" className="ak-alert ak-alert-info text-sm">
                  {t('fallback.weather')}
                </p>
              ) : null}
            </>
          ) : state.status === 'loading' ? (
            <div className="ak-skeleton h-24" aria-hidden="true" />
          ) : (
            <p className="ak-muted text-sm">{t('consult.empty')}</p>
          )}

          <button
            type="button"
            className="ak-btn ak-btn-primary mt-auto"
            disabled={!municipality}
            onClick={() => setSatelliteOpen(true)}
          >
            {t('map.satelliteButton')}
          </button>
        </aside>
      </div>

      {state.data?.provincias?.length ? (
        <section aria-label={t('common.province')} className="grid gap-3 sm:grid-cols-3">
          {state.data.provincias.map((p) => (
            <article key={p.provincia} className="rounded-xl border border-[var(--color-panel-border)] p-4">
              <p className="font-semibold">{p.provincia}</p>
              <p className="mt-1 flex items-center gap-2">
                <span className={`ak-badge ak-status-${p.status.toLowerCase()}`}>{t(`status.${p.status}`)}</span>
                <span className="ak-mono">{formatScore(p.score_confianca)}</span>
              </p>
            </article>
          ))}
        </section>
      ) : null}

      {satelliteOpen && municipality ? (
        <SatelliteInspectorModal municipality={municipality} onClose={() => setSatelliteOpen(false)} />
      ) : null}
    </div>
  );
}
