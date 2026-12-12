import { useI18n } from '../../i18n/I18nContext.jsx';
import { formatMm, formatMoisture, formatScore, normalizeScore, toParagraphs, toSafeList, toSafeText } from '../../utils/formatters.js';

export function FallbackNotice({ weather, synthesis }) {
  const { t } = useI18n();
  if (!weather && !synthesis) return null;
  return (
    <div role="status" aria-live="polite" data-testid="fallback-notice" className="ak-alert ak-alert-info">
      <svg aria-hidden="true" viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-telemetry-cyan)]">
        <path fill="currentColor" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 15h-2v-6h2v6Zm0-8h-2V7h2v2Z" />
      </svg>
      <div className="text-sm">
        <p className="font-semibold">{t('fallback.title')}</p>
        {weather ? <p className="mt-1">{t('fallback.weather')}</p> : null}
        {synthesis ? <p className="mt-1">{t('fallback.synthesis')}</p> : null}
      </div>
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div className="rounded-xl border border-[var(--color-panel-border)] p-3">
      <dt className="ak-muted text-xs">{label}</dt>
      <dd className="ak-mono mt-1 text-lg font-semibold">{value}</dd>
    </div>
  );
}

export default function VerdictCard({ evaluation, advisory }) {
  const { t } = useI18n();
  const source = evaluation ?? advisory ?? {};
  const status = source.status;
  const score = normalizeScore(source.score_confianca);
  const metricas = source.metricas ?? {};
  const statusKey = String(status ?? '').toLowerCase();
  const recommendation = toParagraphs(advisory?.recomendacao_extensao);
  const reasons = toSafeList(evaluation?.justificacoes_tecnicas);

  return (
    <article className="ak-panel ak-panel-glow flex flex-col gap-5 p-4 sm:p-6" aria-labelledby="ak-verdict-title">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="ak-eyebrow">{t('consult.result')}</p>
          <h2 id="ak-verdict-title" className="mt-1 flex flex-wrap items-center gap-3 text-2xl font-bold sm:text-3xl">
            {status ? <span className={`ak-badge text-base ak-status-${statusKey}`}>{t(`status.${status}`)}</span> : null}
          </h2>
          {status ? <p className="ak-muted mt-2 text-sm">{t(`statusHint.${status}`)}</p> : null}
        </div>
        <div className="text-right">
          <p className="ak-muted text-xs">{t('metrics.confidence')}</p>
          <p className="ak-mono text-4xl font-bold">{formatScore(source.score_confianca)}</p>
          <div
            className="mt-2 h-2 w-40 overflow-hidden rounded-full bg-[var(--color-panel-border)]"
            role="meter"
            aria-label={t('metrics.confidence')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={score ?? 0}
            aria-valuetext={formatScore(source.score_confianca)}
          >
            <div className="h-full rounded-full bg-[var(--color-telemetry-cyan)]" style={{ width: `${score ?? 0}%` }} />
          </div>
        </div>
      </header>

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Metric label={t('metrics.recentRain')} value={formatMm(metricas.chuva_acumulada_recente_mm)} />
        <Metric label={t('metrics.rootMoisture')} value={formatMoisture(metricas.humidade_solo_raiz)} />
        <Metric label={t('metrics.forecast7d')} value={formatMm(metricas.previsao_7dias_mm)} />
      </dl>

      {recommendation.length ? (
        <section>
          <h3 className="text-lg font-semibold">{t('consult.recommendation')}</h3>
          <div className="mt-2 flex flex-col gap-2 whitespace-pre-line break-words">
            {recommendation.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </section>
      ) : null}

      {reasons.length ? (
        <section>
          <h3 className="text-lg font-semibold">{t('consult.reasons')}</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 break-words">
            {reasons.map((r, i) => (
              <li key={i}>{toSafeText(r)}</li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}
