import { useEffect, useMemo, useRef, useState } from 'react';
import { getRegionCoordinates } from '../../data/municipalities.js';
import { useI18n } from '../../i18n/useI18n.js';
import { formatFixedDecimal } from '../../utils/format.js';
import {
  buildEsriSatelliteUrl,
  buildNasaSmapMoistureUrl,
  computeCloseUpBox,
  computeEquirectangularBox,
  fetchLatestSentinel2Crop,
  projectToEquirectangularPath,
  sampleSoilMoistureAtNormalizedPoint,
} from '../../utils/satelliteImagery.js';

const IMG_WIDTH = 640;
const IMG_HEIGHT = 440;

/**
 * Displays:
 * 1) Real recent close-up satellite imagery (~3.5 km, 10 m/px Sentinel-2 L2A with Esri fallback)
 * 2) NASA GIBS SMAP L4 root-zone soil moisture layer with compact color legend
 */
export default function RegionSatelliteView({
  regionName,
  provinceName,
  feature,
}) {
  const { t, language } = useI18n();
  const [layer, setLayer] = useState('terrain'); // 'terrain' | 'soil'
  const [sentinelState, setSentinelState] = useState({ key: '', data: null, settled: false });
  const [imageState, setImageState] = useState({ url: '', status: 'loading' });
  const [useFallbackTerrain, setUseFallbackTerrain] = useState(false);
  const [hoverInfo, setHoverInfo] = useState(null);
  const soilCanvasRef = useRef(null);

  const fullBbox = useMemo(
    () =>
      computeEquirectangularBox(feature, {
        width: IMG_WIDTH,
        height: IMG_HEIGHT,
        paddingRatio: 0.25,
      }),
    [feature],
  );

  const targetCoords = useMemo(() => {
    const known = getRegionCoordinates(regionName);
    if (known) return { lat: known[0], lon: known[1] };
    if (fullBbox) return { lat: fullBbox.centerLat, lon: fullBbox.centerLon };
    return null;
  }, [regionName, fullBbox]);

  const closeUpBbox = useMemo(
    () =>
      targetCoords
        ? computeCloseUpBox(targetCoords.lat, targetCoords.lon, {
            spanLon: 0.035,
            width: IMG_WIDTH,
            height: IMG_HEIGHT,
          })
        : null,
    [targetCoords],
  );

  const queryKey = closeUpBbox
    ? `${regionName}|${closeUpBbox.centerLat},${closeUpBbox.centerLon}`
    : '';

  useEffect(() => {
    if (!queryKey || !targetCoords || !closeUpBbox) return undefined;
    const controller = new AbortController();
    let active = true;

    fetchLatestSentinel2Crop({
      lat: targetCoords.lat,
      lon: targetCoords.lon,
      bbox: closeUpBbox,
      width: IMG_WIDTH,
      height: IMG_HEIGHT,
      signal: controller.signal,
    }).then((data) => {
      if (active) {
        setUseFallbackTerrain(false);
        setSentinelState({ key: queryKey, data, settled: true });
      }
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [queryKey, targetCoords, closeUpBbox]);

  const sentinelReady = sentinelState.key === queryKey && sentinelState.settled;
  const sentinelData = sentinelState.key === queryKey ? sentinelState.data : null;

  const closeUpEsriUrl = useMemo(
    () => (closeUpBbox ? buildEsriSatelliteUrl(closeUpBbox, { width: IMG_WIDTH, height: IMG_HEIGHT }) : ''),
    [closeUpBbox],
  );
  const fullEsriUrl = useMemo(
    () => (fullBbox ? buildEsriSatelliteUrl(fullBbox, { width: IMG_WIDTH, height: IMG_HEIGHT }) : ''),
    [fullBbox],
  );
  const soilUrl = useMemo(
    () => (fullBbox ? buildNasaSmapMoistureUrl(fullBbox, { width: IMG_WIDTH, height: IMG_HEIGHT }) : ''),
    [fullBbox],
  );
  const outlinePath = useMemo(
    () => (feature?.geometry && fullBbox ? projectToEquirectangularPath(feature.geometry, fullBbox, IMG_WIDTH, IMG_HEIGHT) : ''),
    [feature, fullBbox],
  );

  const activeTerrainUrl =
    layer === 'soil'
      ? fullEsriUrl
      : sentinelReady && sentinelData?.url && !useFallbackTerrain
        ? sentinelData.url
        : sentinelReady
          ? closeUpEsriUrl
          : '';

  const isWaitingSentinel = layer === 'terrain' && !sentinelReady;
  const isImgLoading =
    isWaitingSentinel || (activeTerrainUrl && (imageState.url !== activeTerrainUrl || imageState.status === 'loading'));
  const hasError =
    Boolean(activeTerrainUrl) && imageState.url === activeTerrainUrl && imageState.status === 'error';

  const activeCoords = layer === 'soil' ? fullBbox : closeUpBbox;
  if (!activeCoords) {
    return null;
  }

  const handleTerrainError = () => {
    if (layer === 'terrain' && sentinelData?.url && !useFallbackTerrain) {
      setUseFallbackTerrain(true);
      return;
    }
    setImageState({ url: activeTerrainUrl, status: 'error' });
  };

  const handleSoilImageLoad = (event) => {
    const img = event.currentTarget;
    if (typeof document === 'undefined') return;
    try {
      const canvas = soilCanvasRef.current ?? document.createElement('canvas');
      canvas.width = IMG_WIDTH;
      canvas.height = IMG_HEIGHT;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.clearRect(0, 0, IMG_WIDTH, IMG_HEIGHT);
        ctx.drawImage(img, 0, 0, IMG_WIDTH, IMG_HEIGHT);
        soilCanvasRef.current = canvas;
      }
    } catch {
      soilCanvasRef.current = null;
    }
  };

  const inspectSoilAtPointer = (event) => {
    if (layer !== 'soil' || hasError || !fullBbox || !soilCanvasRef.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const nx =
      rect.width > 0 ? Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)) : 0.5;
    const ny =
      rect.height > 0 ? Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)) : 0.5;
    const sampled = sampleSoilMoistureAtNormalizedPoint(soilCanvasRef.current, nx, ny);
    if (!sampled) return;
    const lat = Number((fullBbox.maxLat - ny * (fullBbox.maxLat - fullBbox.minLat)).toFixed(3));
    const lon = Number((fullBbox.minLon + nx * (fullBbox.maxLon - fullBbox.minLon)).toFixed(3));
    const isFloating = rect.width >= 480 || rect.width === 0;
    setHoverInfo({
      ...sampled,
      lat,
      lon,
      xPct: nx * 100,
      yPct: ny * 100,
      isFloating,
    });
  };

  return (
    <div
      aria-label={t('cycle.satellite.viewLabel', { region: regionName })}
      className="mt-4 space-y-3 rounded-xl border border-line bg-canvas p-3 sm:p-4"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="grid w-full grid-cols-2 gap-1 rounded-full border border-line bg-surface p-1 sm:inline-flex sm:w-auto sm:items-center sm:gap-1.5">
          <button
            type="button"
            onClick={() => {
              setHoverInfo(null);
              setLayer('terrain');
            }}
            aria-pressed={layer === 'terrain'}
            className={`min-h-9 cursor-pointer rounded-full px-3 py-1.5 text-center text-xs font-semibold transition-colors sm:min-h-0 sm:py-1 ${
              layer === 'terrain'
                ? 'bg-action text-action-ink'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            {t('cycle.satellite.layerTerrain')}
          </button>
          <button
            type="button"
            onClick={() => setLayer('soil')}
            aria-pressed={layer === 'soil'}
            className={`min-h-9 cursor-pointer rounded-full px-3 py-1.5 text-center text-xs font-semibold transition-colors sm:min-h-0 sm:py-1 ${
              layer === 'soil'
                ? 'bg-action text-action-ink'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            {t('cycle.satellite.layerSoil')}
          </button>
        </div>
      </div>

      <div
        onMouseMove={inspectSoilAtPointer}
        onClick={inspectSoilAtPointer}
        onMouseLeave={() => setHoverInfo(null)}
        className={`relative overflow-hidden rounded-xl border border-line bg-surface ${
          layer === 'soil' && !hasError ? 'cursor-crosshair' : ''
        }`}
      >
        {activeTerrainUrl ? (
          <img
            src={activeTerrainUrl}
            alt={t('cycle.satellite.terrainAlt', { region: regionName, province: provinceName })}
            onLoad={() => setImageState({ url: activeTerrainUrl, status: 'loaded' })}
            onError={handleTerrainError}
            className="block aspect-[16/11] w-full object-cover"
          />
        ) : (
          <div className="aspect-[16/11] w-full bg-surface" />
        )}

        {layer === 'soil' && !hasError ? (
          <>
            <img
              src={soilUrl}
              crossOrigin="anonymous"
              onLoad={handleSoilImageLoad}
              alt={t('cycle.satellite.soilAlt', { region: regionName, province: provinceName })}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80"
            />
            {outlinePath ? (
              <svg
                viewBox={`0 0 ${IMG_WIDTH} ${IMG_HEIGHT}`}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <path
                  d={outlinePath}
                  fill="rgba(32, 207, 255, 0.08)"
                  stroke="#20cfff"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                />
              </svg>
            ) : null}

            {hoverInfo ? (
              <>
                <span
                  aria-hidden="true"
                  style={{ left: `${hoverInfo.xPct}%`, top: `${hoverInfo.yPct}%` }}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-canvas/80 p-1 shadow"
                />
                {hoverInfo.isFloating ? (
                  <div
                    role="status"
                    style={{
                      left: `${Math.min(Math.max(hoverInfo.xPct, 4), 96)}%`,
                      top: `${Math.min(Math.max(hoverInfo.yPct, 6), 94)}%`,
                      transform: `translate(${hoverInfo.xPct > 55 ? '-104%' : '12px'}, ${
                        hoverInfo.yPct > 60 ? '-106%' : '12px'
                      })`,
                    }}
                    className="pointer-events-none absolute z-20 w-60 max-w-[85%] rounded-lg border border-line bg-canvas/95 p-2.5 text-left shadow-xl backdrop-blur-md"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                        <span
                          aria-hidden="true"
                          style={{ backgroundColor: hoverInfo.rgb ?? 'transparent' }}
                          className={`size-3 shrink-0 rounded-full border border-white/60 ${
                            hoverInfo.rgb ? '' : 'border-dashed'
                          }`}
                        />
                        {t(`cycle.satellite.tiers.${hoverInfo.tier}.title`)}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-ink-muted">
                      {t(`cycle.satellite.tiers.${hoverInfo.tier}.detail`)}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-ink-subtle">
                      <span>
                        {hoverInfo.moisture !== null
                          ? `${formatFixedDecimal(hoverInfo.moisture, language)} m³/m³`
                          : '—'}
                      </span>
                      <span>
                        {hoverInfo.lat}°, {hoverInfo.lon}°
                      </span>
                    </div>
                  </div>
                ) : null}
              </>
            ) : null}
          </>
        ) : null}

        {isImgLoading && !hasError ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-canvas/70 text-xs font-semibold text-ink">
            {t('cycle.satellite.loading')}
          </div>
        ) : null}

        {hasError ? (
          <div className="absolute inset-0 flex items-center justify-center bg-canvas/90 p-4 text-center text-xs text-ink-muted">
            {t('cycle.satellite.error')}
          </div>
        ) : null}
      </div>

      {layer === 'soil' && hoverInfo && !hoverInfo.isFloating ? (
        <div
          role="status"
          className="rounded-lg border border-line bg-surface p-3 text-left shadow-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
              <span
                aria-hidden="true"
                style={{ backgroundColor: hoverInfo.rgb ?? 'transparent' }}
                className={`size-3 shrink-0 rounded-full border border-white/60 ${
                  hoverInfo.rgb ? '' : 'border-dashed'
                }`}
              />
              {t(`cycle.satellite.tiers.${hoverInfo.tier}.title`)}
            </span>
            <button
              type="button"
              onClick={() => setHoverInfo(null)}
              aria-label={t('cycle.satellite.closeLegend')}
              className="inline-flex size-6 cursor-pointer items-center justify-center rounded-full border border-line bg-canvas text-[11px] text-ink-muted"
            >
              ✕
            </button>
          </div>
          <p className="mt-1 text-xs leading-snug text-ink-muted">
            {t(`cycle.satellite.tiers.${hoverInfo.tier}.detail`)}
          </p>
          <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] text-ink-subtle">
            <span>
              {hoverInfo.moisture !== null
                ? `${formatFixedDecimal(hoverInfo.moisture, language)} m³/m³`
                : '—'}
            </span>
            <span>
              {hoverInfo.lat}°, {hoverInfo.lon}°
            </span>
          </div>
        </div>
      ) : null}

      {layer === 'soil' ? (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: '#ffa200' }} aria-hidden="true" />
              {t('cycle.satellite.legendDry')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: '#ffff00' }} aria-hidden="true" />
              0,11
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: '#009225' }} aria-hidden="true" />
              {t('cycle.satellite.legendModerate')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: '#00ffff' }} aria-hidden="true" />
              {t('cycle.satellite.legendWet')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ backgroundColor: '#0000ff' }} aria-hidden="true" />
              {t('cycle.satellite.legendVeryWet')}
            </span>
          </div>
          <span className="text-[10px] text-ink-subtle">{t('cycle.satellite.hoverHint')}</span>
        </div>
      ) : null}

      <div className="flex flex-col items-start gap-1 font-mono text-[11px] text-ink-subtle sm:flex-row sm:items-center sm:justify-between sm:gap-2">
        <span>
          {regionName} ({activeCoords.centerLat}°, {activeCoords.centerLon}°)
        </span>
        <span>
          {layer === 'soil'
            ? t('cycle.satellite.sourceSoil')
            : sentinelData?.url && !useFallbackTerrain
              ? t('cycle.satellite.sourceSentinel', {
                  date: sentinelData.captureIso,
                  clouds: sentinelData.cloudCoverPct ?? '—',
                })
              : t('cycle.satellite.sourceTerrain')}
        </span>
      </div>
    </div>
  );
}
