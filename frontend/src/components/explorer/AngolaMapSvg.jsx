import { useMemo } from 'react';
import provinciasGeo from '../../data/geo/angola-provincias-2021.json';
import municipiosGeo from '../../data/geo/angola-municipios-planalto-2006.json';
import { PROVINCIA_ISO } from '../../config/catalogFallback.js';
import { useI18n } from '../../i18n/I18nContext.jsx';
import { formatScore } from '../../utils/formatters.js';

const WIDTH = 640;
const HEIGHT = 520;
const PAD = 16;
const TARGET_ISOS = Object.values(PROVINCIA_ISO);

const STATUS_FILL = {
  FAVORAVEL: '#22A06B',
  AGUARDAR: '#E58A32',
  DESFAVORAVEL: '#FC3D21',
};

function eachRing(geometry, fn) {
  if (!geometry) return;
  if (geometry.type === 'Polygon') geometry.coordinates.forEach(fn);
  else if (geometry.type === 'MultiPolygon') geometry.coordinates.forEach((poly) => poly.forEach(fn));
}

function computeBounds(features) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  features.forEach((f) =>
    eachRing(f.geometry, (ring) =>
      ring.forEach(([x, y]) => {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }),
    ),
  );
  return { minX, minY, maxX, maxY };
}

function makeProjection(bounds) {
  const midLat = ((bounds.minY + bounds.maxY) / 2) * (Math.PI / 180);
  const kx = Math.cos(midLat);
  const w = (bounds.maxX - bounds.minX) * kx;
  const h = bounds.maxY - bounds.minY;
  const scale = Math.min((WIDTH - PAD * 2) / w, (HEIGHT - PAD * 2) / h);
  const offX = (WIDTH - w * scale) / 2;
  const offY = (HEIGHT - h * scale) / 2;
  return ([lon, lat]) => [offX + (lon - bounds.minX) * kx * scale, offY + (bounds.maxY - lat) * scale];
}

function toPath(geometry, project) {
  const parts = [];
  eachRing(geometry, (ring) => {
    if (!ring.length) return;
    const pts = ring.map((c) => project(c).map((v) => v.toFixed(1)).join(','));
    parts.push(`M${pts.join('L')}Z`);
  });
  return parts.join('');
}

function centroid(geometry, project) {
  let sx = 0;
  let sy = 0;
  let n = 0;
  eachRing(geometry, (ring) =>
    ring.forEach((c) => {
      const [x, y] = project(c);
      sx += x;
      sy += y;
      n += 1;
    }),
  );
  return n ? [sx / n, sy / n] : [0, 0];
}

const STATIC_GEO = (() => {
  const provFeatures = (provinciasGeo?.features ?? []).filter((f) => TARGET_ISOS.includes(f.properties?.iso));
  const muniFeatures = municipiosGeo?.features ?? [];
  const bounds = computeBounds(provFeatures.length ? provFeatures : muniFeatures);
  const project = makeProjection(bounds);
  return {
    provinces: provFeatures.map((f) => ({
      iso: f.properties.iso,
      nome: f.properties.nome,
      d: toPath(f.geometry, project),
      center: centroid(f.geometry, project),
    })),
    municipalities: muniFeatures.map((f) => ({
      id: f.properties.id,
      nome: f.properties.nome,
      provincia: f.properties.provincia,
      d: toPath(f.geometry, project),
      center: centroid(f.geometry, project),
    })),
  };
})();

export default function AngolaMapSvg({ overview, selection, onSelectProvince, onSelectMunicipality }) {
  const { t } = useI18n();

  const provinceStatus = useMemo(() => {
    const map = new Map();
    (overview?.provincias ?? []).forEach((p) => map.set(p.provincia, p));
    return map;
  }, [overview]);

  const municipalityStatus = useMemo(() => {
    const map = new Map();
    (overview?.municipios ?? []).forEach((m) => map.set(m.municipio, m));
    return map;
  }, [overview]);

  return (
    <figure className="m-0">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-auto w-full"
        role="group"
        aria-label={`${t('map.title')} — Huambo, Bié, Huíla`}
      >
        <rect width={WIDTH} height={HEIGHT} rx="16" fill="#080F1E" />
        {STATIC_GEO.provinces.map((p) => {
          const info = provinceStatus.get(p.nome);
          const selected = p.nome === selection.provincia;
          return (
            <path
              key={p.iso}
              d={p.d}
              fill={info ? STATUS_FILL[info.status] : '#1D3A5C'}
              fillOpacity={selected ? 0.12 : 0.35}
              stroke={selected ? '#20CFFF' : '#647F9B'}
              strokeWidth={selected ? 2.5 : 1.2}
              tabIndex={0}
              role="button"
              aria-pressed={selected}
              aria-label={`${p.nome}${info ? ` — ${t(`status.${info.status}`)} ${formatScore(info.score_confianca)}` : ''}`}
              className="cursor-pointer focus:outline-none"
              onClick={() => onSelectProvince(p.nome)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectProvince(p.nome);
                }
              }}
            >
              <title>{p.nome}</title>
            </path>
          );
        })}
        {STATIC_GEO.municipalities.map((m) => {
          const inSelected = m.provincia === selection.provincia;
          const info = municipalityStatus.get(m.nome);
          const selected = inSelected && m.nome === selection.municipio;
          const fill = inSelected && info ? STATUS_FILL[info.status] : 'transparent';
          return (
            <path
              key={m.id ?? m.nome}
              d={m.d}
              fill={fill}
              fillOpacity={selected ? 0.9 : 0.55}
              stroke={selected ? '#EAF2F8' : inSelected ? '#0B1D35' : 'rgb(100 127 155 / 0.45)'}
              strokeWidth={selected ? 2.2 : 0.8}
              pointerEvents={inSelected ? 'auto' : 'none'}
              tabIndex={inSelected ? 0 : -1}
              role={inSelected ? 'button' : undefined}
              aria-hidden={inSelected ? undefined : 'true'}
              aria-pressed={inSelected ? selected : undefined}
              aria-label={
                inSelected
                  ? `${m.nome}${info ? ` — ${t(`status.${info.status}`)} ${formatScore(info.score_confianca)}` : ''}`
                  : undefined
              }
              className={inSelected ? 'cursor-pointer focus:outline-none' : undefined}
              onClick={inSelected ? () => onSelectMunicipality(m.nome) : undefined}
              onKeyDown={
                inSelected
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectMunicipality(m.nome);
                      }
                    }
                  : undefined
              }
            >
              <title>{m.nome}</title>
            </path>
          );
        })}
        {STATIC_GEO.provinces.map((p) => (
          <text
            key={`label-${p.iso}`}
            x={p.center[0]}
            y={p.center[1]}
            textAnchor="middle"
            fill="#EAF2F8"
            fontSize="18"
            fontWeight="700"
            paintOrder="stroke"
            stroke="#080F1E"
            strokeWidth="4"
            pointerEvents="none"
          >
            {p.nome}
          </text>
        ))}
      </svg>
      <figcaption className="mt-3 flex flex-wrap gap-2 text-sm">
        {Object.keys(STATUS_FILL).map((s) => (
          <span key={s} className={`ak-badge ak-status-${s.toLowerCase()}`}>
            {t(`status.${s}`)}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
