import { useId, useState } from 'react';
import { useI18n } from '../../i18n/I18nContext.jsx';

const SIZE = 360;
const C = SIZE / 2;
const R_OUT = 168;
const R_IN = 118;
const R_MONTH_OUT = 112;
const R_MONTH_IN = 86;

const LEVEL_COLOR = { high: '#22A06B', medium: '#E58A32', low: '#1D3A5C' };
const STATUS_LEVEL = { FAVORAVEL: 'high', AGUARDAR: 'medium', DESFAVORAVEL: 'low' };
const MONTH_STATUS_COLOR = { FAVORAVEL: '#22A06B', AGUARDAR: '#E58A32', DESFAVORAVEL: '#FC3D21' };

function polar(r, angle) {
  return [C + r * Math.cos(angle), C + r * Math.sin(angle)];
}

function arc(rIn, rOut, a0, a1) {
  const [x0, y0] = polar(rOut, a0);
  const [x1, y1] = polar(rOut, a1);
  const [x2, y2] = polar(rIn, a1);
  const [x3, y3] = polar(rIn, a0);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${x0.toFixed(2)},${y0.toFixed(2)}A${rOut},${rOut} 0 ${large} 1 ${x1.toFixed(2)},${y1.toFixed(2)}L${x2.toFixed(2)},${y2.toFixed(2)}A${rIn},${rIn} 0 ${large} 0 ${x3.toFixed(2)},${y3.toFixed(2)}Z`;
}

function weekValue(w) {
  return Number(w.probabilidade_sementeira_pct ?? w.indice_favorabilidade ?? 0);
}

function weekLevel(w) {
  return w.nivel ?? STATUS_LEVEL[w.status] ?? 'low';
}

function inWindow(week, start, end) {
  if (!start || !end) return false;
  return start <= end ? week >= start && week <= end : week >= start || week <= end;
}

export default function AgroCycleRing({ weeks = [], months = [], window: win, currentWeek }) {
  const { t } = useI18n();
  const titleId = useId();
  const [hover, setHover] = useState(null);
  const step = (Math.PI * 2) / 52;
  const start = -Math.PI / 2;
  const maxValue = Math.max(1, ...weeks.map(weekValue));
  const focus = hover ?? weeks.find((w) => w.semana === currentWeek) ?? null;

  return (
    <div className="flex flex-col items-center gap-3">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="w-full max-w-[420px]" role="img" aria-labelledby={titleId}>
        <title id={titleId}>{`${t('cycle.weeks')}: 52 · ${t('cycle.months')}: 12`}</title>
        <circle cx={C} cy={C} r={R_OUT + 6} fill="#080F1E" stroke="#1D3A5C" />
        {weeks.map((w, i) => {
          const a0 = start + i * step + 0.006;
          const a1 = start + (i + 1) * step - 0.006;
          const rOut = R_IN + ((R_OUT - R_IN) * Math.max(0.18, weekValue(w) / maxValue));
          const highlighted = inWindow(w.semana, win?.semana_inicio, win?.semana_fim);
          return (
            <path
              key={w.semana}
              data-semana={w.semana}
              d={arc(R_IN, rOut, a0, a1)}
              fill={LEVEL_COLOR[weekLevel(w)]}
              fillOpacity={highlighted ? 1 : 0.6}
              stroke={w.semana === currentWeek ? '#EAF2F8' : highlighted ? '#20CFFF' : 'none'}
              strokeWidth={w.semana === currentWeek ? 2 : 1}
              onMouseEnter={() => setHover(w)}
              onMouseLeave={() => setHover(null)}
            >
              <title>{`${t('cycle.week')} ${w.semana}: ${Math.round(weekValue(w))}%`}</title>
            </path>
          );
        })}
        {months.map((m, i) => {
          const a0 = start + (i * Math.PI * 2) / 12 + 0.01;
          const a1 = start + ((i + 1) * Math.PI * 2) / 12 - 0.01;
          const [lx, ly] = polar((R_MONTH_IN + R_MONTH_OUT) / 2, (a0 + a1) / 2);
          return (
            <g key={m.mes}>
              <path d={arc(R_MONTH_IN, R_MONTH_OUT, a0, a1)} fill={MONTH_STATUS_COLOR[m.status] ?? '#1D3A5C'} fillOpacity="0.35" />
              <text x={lx} y={ly + 4} textAnchor="middle" fontSize="11" fill="#EAF2F8" fontWeight="600">
                {String(m.nome ?? m.mes).slice(0, 3)}
              </text>
            </g>
          );
        })}
        <text x={C} y={C - 10} textAnchor="middle" fill="#A9BCCF" fontSize="12">
          {focus ? `${t('cycle.week')} ${focus.semana}` : t('cycle.window')}
        </text>
        <text x={C} y={C + 18} textAnchor="middle" fill="#EAF2F8" fontSize="24" fontWeight="700" className="ak-mono">
          {focus ? `${Math.round(weekValue(focus))}%` : win?.semana_inicio ? `${win.semana_inicio}–${win.semana_fim}` : '—'}
        </text>
      </svg>
      <ul className="flex flex-wrap justify-center gap-3 text-xs">
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-[#22A06B]" aria-hidden="true" /> {t('status.FAVORAVEL')}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm bg-[#E58A32]" aria-hidden="true" /> {t('status.AGUARDAR')}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm border border-[#20CFFF]" aria-hidden="true" /> {t('cycle.window')}
        </li>
      </ul>
    </div>
  );
}
