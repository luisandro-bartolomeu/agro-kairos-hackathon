import { useId, useState } from 'react';
import { useI18n } from '../../i18n/I18nContext.jsx';
import { BASELINE_NOVEMBRO, PROVINCIAS } from '../../config/catalogFallback.js';
import { formatMm, formatMoisture, formatPercent, formatRange } from '../../utils/formatters.js';

const BLIPS = {
  Huambo: { x: 148, y: 138, tone: 'favoravel' },
  'Bié': { x: 222, y: 118, tone: 'aguardar' },
  'Huíla': { x: 98, y: 222, tone: 'desfavoravel' },
};

const TONE_COLOR = {
  favoravel: 'var(--color-favoravel)',
  aguardar: 'var(--color-aguardar)',
  desfavoravel: 'var(--color-desfavoravel)',
};

const TONE_TEXT = {
  favoravel: 'var(--color-favoravel-text)',
  aguardar: 'var(--color-aguardar-text)',
  desfavoravel: 'var(--color-desfavoravel-text)',
};

function blipRadius(rain) {
  return 6 + rain / 22;
}

export default function HeroLiveRadar() {
  const { t } = useI18n();
  const [active, setActive] = useState('Huambo');
  const headingId = useId();
  const data = BASELINE_NOVEMBRO[active];
  const tone = BLIPS[active].tone;

  return (
    <section aria-labelledby={headingId} className="ak-panel ak-panel-glow p-4 sm:p-6">
      <div className="flex flex-col gap-1">
        <p className="ak-eyebrow">NASA · GPM IMERG · SMAP L4 · 2000–2024</p>
        <h2 id={headingId} className="text-xl font-semibold sm:text-2xl">
          {t('home.radarTitle')}
        </h2>
        <p className="ak-muted text-sm">{t('home.radarLead')}</p>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,320px)_1fr] lg:items-center">
        <svg viewBox="0 0 320 320" className="mx-auto w-full max-w-[320px]" aria-hidden="true">
          <defs>
            <radialGradient id="ak-radar-bg" cx="50%" cy="50%" r="50%">
              <stop offset="0" stopColor="#0B1D35" />
              <stop offset="1" stopColor="#080F1E" />
            </radialGradient>
            <linearGradient id="ak-sweep" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#20CFFF" stopOpacity="0" />
              <stop offset="1" stopColor="#20CFFF" stopOpacity="0.45" />
            </linearGradient>
          </defs>
          <circle cx="160" cy="160" r="150" fill="url(#ak-radar-bg)" stroke="#1D3A5C" />
          {[115, 80, 45].map((r) => (
            <circle key={r} cx="160" cy="160" r={r} fill="none" stroke="#1D3A5C" strokeDasharray="3 5" />
          ))}
          <path d="M160 10V310M10 160H310" stroke="#1D3A5C" />
          <g className="motion-safe:animate-[spin_7s_linear_infinite]" style={{ transformOrigin: '160px 160px' }}>
            <path d="M160 160 L310 160 A150 150 0 0 0 266 54 Z" fill="url(#ak-sweep)" />
          </g>
          {PROVINCIAS.map((p) => {
            const b = BLIPS[p];
            const r = blipRadius(BASELINE_NOVEMBRO[p].chuva_mm);
            const selected = p === active;
            return (
              <g key={p}>
                {selected ? <circle cx={b.x} cy={b.y} r={r + 9} fill="none" stroke={TONE_COLOR[b.tone]} strokeOpacity="0.5" /> : null}
                <circle cx={b.x} cy={b.y} r={r} fill={TONE_COLOR[b.tone]} fillOpacity={selected ? 0.95 : 0.55} />
                <text x={b.x} y={b.y + r + 15} textAnchor="middle" fill="#EAF2F8" fontSize="12" fontWeight="600">
                  {p}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="flex flex-col gap-4">
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {PROVINCIAS.map((p) => {
              const selected = p === active;
              return (
                <li key={p}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setActive(p)}
                    className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${
                      selected
                        ? 'border-[var(--color-telemetry-cyan)] bg-[rgb(0_166_214/0.1)]'
                        : 'border-[var(--color-panel-border)] hover:border-[var(--color-steel-blue)]'
                    }`}
                  >
                    <span className="block text-sm font-semibold">{p}</span>
                    <span className="ak-mono block text-lg">{formatMm(BASELINE_NOVEMBRO[p].chuva_mm)}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          <dl aria-live="polite" className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--color-panel-border)] p-4">
            <div>
              <dt className="ak-muted text-xs">{t('metrics.novemberRain')}</dt>
              <dd className="ak-mono text-lg font-semibold">{formatMm(data.chuva_mm)}</dd>
            </div>
            <div>
              <dt className="ak-muted text-xs">{t('metrics.rootMoisture')}</dt>
              <dd className="ak-mono text-lg font-semibold">{formatMoisture(data.humidade_raiz)}</dd>
            </div>
            <div>
              <dt className="ak-muted text-xs">{t('metrics.week47')}</dt>
              <dd className="ak-mono text-lg font-semibold">{formatPercent(data.semana47_pct)}</dd>
            </div>
            <div>
              <dt className="ak-muted text-xs">{t('metrics.falseStarts')}</dt>
              <dd className="ak-mono text-lg font-semibold" style={{ color: TONE_TEXT[tone] }}>
                {formatPercent(data.falsos_inicios_pct)}
              </dd>
              <dd className="ak-muted text-xs">
                {t('cycle.epochs', { n: data.falsos_inicios_ocorrencias, total: data.total_epocas })} · IC90 {formatRange(data.ic90_pct)}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
