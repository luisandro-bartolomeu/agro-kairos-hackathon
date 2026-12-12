import { useMemo, useState } from 'react';
import adm1Geo from '../../data/geo/angola-provincias-2021.json';
import { useExplorerSelection } from '../../hooks/useExplorerSelection.js';
import { useI18n } from '../../i18n/useI18n.js';
import { ROUTES } from '../../routing/routes.js';
import { getCropDisplayLabel } from '../../utils/cropDisplay.js';
import { formatMillimetres } from '../../utils/format.js';
import { computeBoundingBox, createSvgProjector } from '../../utils/geoProjection.js';
import AppLink from '../ui/AppLink.jsx';

/** Verified Nov values from backend data/processed_baseline.json (NASA POWER & IMERG 2000-2024). */
const PILOT_PROVINCES = Object.freeze({
  'AO-HUA': {
    name: 'Huambo',
    crop: 'Milho',
    rainMm: 219.5,
    moisturePct: 48,
    successPct: 68,
    coords: [-12.78, 15.74],
    labelAlign: { dx: -8, dy: 3, anchor: 'end' },
  },
  'AO-BIE': {
    name: 'Bié',
    crop: 'Feijão',
    rainMm: 152.9,
    moisturePct: 30,
    successPct: 60,
    coords: [-12.38, 16.94],
    labelAlign: { dx: 8, dy: -2, anchor: 'start' },
  },
  'AO-HUI': {
    name: 'Huíla',
    crop: 'Milho',
    rainMm: 137.6,
    moisturePct: 44,
    successPct: 24,
    coords: [-14.92, 13.5],
    labelAlign: { dx: -7, dy: 11, anchor: 'end' },
  },
});

const PILOT_LIST = Object.values(PILOT_PROVINCES);
const SVG_SIZE = 280;

/**
 * Interactive Central Plateau radar displayed inside the Hero right column.
 * Renders Angola's real province geometry from bundled GeoJSON with zero network calls.
 */
export default function HeroLiveRadar() {
  const { t, language } = useI18n();
  const { updateSelection } = useExplorerSelection();
  const [selectedProvince, setSelectedProvince] = useState('Huambo');

  const mapShapes = useMemo(() => {
    const bbox = computeBoundingBox(adm1Geo.features);
    const { project, toPath } = createSvgProjector(bbox, {
      width: SVG_SIZE,
      height: SVG_SIZE,
      padding: 14,
    });
    return adm1Geo.features.map((feature, index) => {
      const iso = feature.properties?.iso || feature.properties?.shapeISO;
      const nome = feature.properties?.nome || feature.properties?.shapeName;
      const pilot =
        PILOT_PROVINCES[iso] ??
        PILOT_LIST.find((entry) => entry.name === nome) ??
        null;
      return {
        key: `${iso || nome || 'prov'}-${index}`,
        pilot,
        pilotName: pilot?.name ?? null,
        d: toPath(feature.geometry),
        pin: pilot ? project([pilot.coords[1], pilot.coords[0]]) : null,
      };
    });
  }, []);

  const activePreset =
    PILOT_LIST.find((entry) => entry.name === selectedProvince) ?? PILOT_LIST[0];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-line bg-surface/90 p-4 shadow-2xl sm:p-5">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-20 size-56 rounded-full bg-aurora-cyan/10 blur-3xl"
      />

      <div className="relative flex flex-col items-start gap-2.5 border-b border-line/80 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wide text-ink-muted">
          <span className="size-2 rounded-full bg-interactive" aria-hidden="true" />
          {t('home.hero.radar.eyebrow')}
        </span>

        <div className="grid w-full grid-cols-3 gap-1 rounded-full border border-line bg-canvas/80 p-0.5 sm:flex sm:w-auto sm:items-center">
          {PILOT_LIST.map((entry) => {
            const active = entry.name === activePreset.name;
            return (
              <button
                key={entry.name}
                type="button"
                onClick={() => setSelectedProvince(entry.name)}
                aria-pressed={active}
                className={`min-h-8 cursor-pointer rounded-full px-2.5 py-1 text-center text-[11px] font-semibold transition-colors sm:min-h-0 sm:py-0.5 ${
                  active
                    ? 'bg-action text-action-ink'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {entry.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative mt-3 flex justify-center">
        <svg
          viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
          role="img"
          aria-label={t('home.hero.radar.mapLabel')}
          className="h-48 w-full max-w-[17.5rem] sm:h-60"
        >
          {mapShapes.map((shape) => {
            const isPilot = Boolean(shape.pilotName);
            const isActive = shape.pilotName === activePreset.name;
            return (
              <path
                key={shape.key}
                d={shape.d}
                onClick={isPilot ? () => setSelectedProvince(shape.pilotName) : undefined}
                fill={
                  isActive
                    ? 'rgba(34, 160, 107, 0.72)'
                    : isPilot
                      ? 'rgba(32, 207, 255, 0.34)'
                      : 'rgba(111, 155, 253, 0.06)'
                }
                stroke={
                  isActive
                    ? '#4ce0a2'
                    : isPilot
                      ? '#20cfff'
                      : 'rgba(111, 155, 253, 0.22)'
                }
                strokeWidth={isActive ? 2 : isPilot ? 1.2 : 0.7}
                className={isPilot ? 'cursor-pointer transition-colors duration-200' : undefined}
              />
            );
          })}

          {mapShapes
            .filter((shape) => shape.pin)
            .map((shape) => {
              const isActive = shape.pilotName === activePreset.name;
              const [cx, cy] = shape.pin;
              const align = shape.pilot?.labelAlign ?? { dx: 7, dy: 3, anchor: 'start' };
              return (
                <g
                  key={`pin-${shape.pilotName}`}
                  onClick={() => setSelectedProvince(shape.pilotName)}
                  className="cursor-pointer"
                >
                  {isActive ? (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={10}
                      fill="none"
                      stroke="#20cfff"
                      strokeWidth="1.2"
                      strokeDasharray="3 2"
                    />
                  ) : null}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isActive ? 4.4 : 3.2}
                    fill={isActive ? '#4ce0a2' : '#20cfff'}
                    stroke="#070b14"
                    strokeWidth="1.5"
                  />
                  <text
                    x={cx + align.dx}
                    y={cy + align.dy}
                    textAnchor={align.anchor}
                    fontSize="9.5"
                    fontWeight={isActive ? '700' : '600'}
                    fill={isActive ? '#f8fafc' : '#cbd5e1'}
                  >
                    {shape.pilotName}
                  </text>
                </g>
              );
            })}
        </svg>
      </div>

      <div className="relative mt-2 rounded-xl border border-line/90 bg-canvas/85 p-3">
        <div className="flex flex-col items-start gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-ink">
              {activePreset.name} · {getCropDisplayLabel(activePreset.crop, language)}
            </p>
            <p className="text-[11px] text-ink-subtle">{t('home.hero.radar.windowLabel')}</p>
          </div>
          <AppLink
            to={ROUTES.map}
            onClick={() =>
              updateSelection({
                province: activePreset.name,
                municipality: '',
                crop: activePreset.crop,
              })
            }
            className="inline-flex min-h-9 w-full items-center justify-center gap-1 rounded-full border border-line-strong bg-surface px-3 py-1.5 text-[11px] font-semibold text-interactive transition-colors hover:border-interactive sm:min-h-0 sm:w-auto sm:py-1"
          >
            {t('home.hero.radar.openMap')}
            <span aria-hidden="true">→</span>
          </AppLink>
        </div>

        <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-line/70 pt-2.5 text-left">
          <div>
            <dt className="text-[10px] leading-tight text-ink-subtle">{t('home.hero.radar.rainLabel')}</dt>
            <dd className="mt-0.5 font-mono text-xs font-semibold text-ink">
              {formatMillimetres(activePreset.rainMm, language)}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] leading-tight text-ink-subtle">{t('home.hero.radar.moistureLabel')}</dt>
            <dd className="mt-0.5 font-mono text-xs font-semibold text-ink">
              {activePreset.moisturePct}%
            </dd>
          </div>
          <div>
            <dt className="text-[10px] leading-tight text-ink-subtle">{t('home.hero.radar.successLabel')}</dt>
            <dd className="mt-0.5 font-mono text-xs font-semibold text-interactive">
              {activePreset.successPct}%
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
