import { useEffect, useId, useRef, useState } from 'react';
import { useI18n } from '../../i18n/I18nContext.jsx';
import {
  gibsSmapWmsUrl,
  resolveRealImagery,
  sampleCanvasMoisture,
  smapLegendGradient,
  smapLegendStops,
} from '../../utils/satelliteImagery.js';
import { formatMoisture } from '../../utils/formatters.js';

function SmapLayer({ lat, lon }) {
  const { t } = useI18n();
  const canvasRef = useRef(null);
  const [state, setState] = useState('loading');
  const [reading, setReading] = useState(null);
  const url = gibsSmapWmsUrl(lat, lon);

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext?.('2d', { willReadFrequently: true });
      if (!canvas || !ctx) {
        setState('error');
        return;
      }
      canvas.width = img.naturalWidth || 768;
      canvas.height = img.naturalHeight || 768;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      setState('ready');
    };
    img.onerror = () => !cancelled && setState('error');
    img.src = url;
    return () => {
      cancelled = true;
      img.onload = null;
      img.onerror = null;
    };
  }, [url]);

  const readAt = (clientX, clientY) => {
    const canvas = canvasRef.current;
    if (!canvas || state !== 'ready') return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    setReading({ x: clientX - rect.left, y: clientY - rect.top, value: sampleCanvasMoisture(canvas, x, y) });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-[var(--color-panel-border)] bg-[#0B1D35]">
        <canvas
          ref={canvasRef}
          className="h-full w-full touch-none"
          style={{ imageRendering: 'pixelated' }}
          aria-label={t('map.hoverHint')}
          onMouseMove={(e) => readAt(e.clientX, e.clientY)}
          onMouseLeave={() => setReading(null)}
          onTouchStart={(e) => e.touches[0] && readAt(e.touches[0].clientX, e.touches[0].clientY)}
          onTouchMove={(e) => e.touches[0] && readAt(e.touches[0].clientX, e.touches[0].clientY)}
        />
        <span className="pointer-events-none absolute top-1/2 left-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white" />
        {state === 'loading' ? <div className="ak-skeleton absolute inset-0" aria-hidden="true" /> : null}
        {state === 'error' ? (
          <p className="absolute inset-x-3 bottom-3 rounded-lg bg-[rgb(8_15_30/0.85)] p-2 text-sm">{t('errors.network')}</p>
        ) : null}
        {reading ? (
          <div
            className="pointer-events-none absolute z-10 rounded-lg border border-[var(--color-panel-border)] bg-[rgb(8_15_30/0.92)] px-2 py-1 text-xs"
            style={{ left: Math.min(reading.x + 12, 240), top: Math.max(reading.y - 36, 4) }}
          >
            {reading.value ? (
              <>
                <span className="ak-mono font-semibold">{formatMoisture(reading.value.moisture)}</span>{' '}
                <span>· {t(`smap.${reading.value.tier}`)}</span>
              </>
            ) : (
              t('map.noData')
            )}
          </div>
        ) : null}
      </div>
      <p aria-live="polite" className="ak-mono text-sm">
        {reading?.value
          ? `${formatMoisture(reading.value.moisture)} · ${t(`smap.${reading.value.tier}`)}`
          : t('map.hoverHint')}
      </p>
      <div>
        <p className="ak-label mb-1">{t('map.legend')} (m³/m³)</p>
        <div className="h-3 w-full rounded-full" style={{ background: smapLegendGradient() }} aria-hidden="true" />
        <div className="ak-mono mt-1 flex justify-between text-xs">
          {smapLegendStops().map((s) => (
            <span key={s.value}>{s.value.toFixed(2)}</span>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-xs">
          <span>{t('smap.veryLow')}</span>
          <span>{t('smap.medium')}</span>
          <span>{t('smap.veryHigh')}</span>
        </div>
      </div>
    </div>
  );
}

function RealImageryLayer({ lat, lon }) {
  const { t } = useI18n();
  const [scene, setScene] = useState(null);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    resolveRealImagery(lat, lon, { signal: controller.signal })
      .then((s) => setScene(s))
      .catch(() => {});
    return () => controller.abort();
  }, [lat, lon]);

  if (!scene) return <div className="ak-skeleton aspect-square w-full" aria-label={t('common.loading')} />;

  return (
    <div className="flex flex-col gap-2">
      <img
        src={scene.imageUrl}
        alt={`${t('map.realImage')} — ${lat.toFixed(3)}, ${lon.toFixed(3)}`}
        className="aspect-square w-full rounded-xl border border-[var(--color-panel-border)] object-cover"
        onError={() => setImgFailed(true)}
      />
      <p className="ak-muted text-sm">
        {scene.isFallback || imgFailed
          ? t('map.fallbackImagery')
          : `${t('map.recentPass')} · Sentinel-2 · ${scene.date}${Number.isFinite(scene.cloudCover) ? ` · ${Math.round(scene.cloudCover)}% ☁` : ''}`}
      </p>
    </div>
  );
}

export default function SatelliteInspectorModal({ municipality, onClose }) {
  const { t } = useI18n();
  const dialogRef = useRef(null);
  const titleId = useId();
  const [layer, setLayer] = useState('real');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open && typeof dialog.showModal === 'function') {
      try {
        dialog.showModal();
      } catch {
        dialog.setAttribute('open', '');
      }
    }
    return () => {
      if (dialog?.open && typeof dialog.close === 'function') dialog.close();
    };
  }, []);

  const { latitude: lat, longitude: lon } = municipality;

  return (
    <dialog
      ref={dialogRef}
      className="ak-dialog m-auto"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="flex items-center justify-between gap-3 border-b border-[var(--color-panel-border)] px-4 py-3">
        <h2 id={titleId} className="text-base font-semibold">
          {municipality.nome}, {municipality.provincia}
        </h2>
        <button type="button" className="ak-btn ak-btn-ghost min-h-10 px-3" onClick={onClose}>
          {t('common.close')}
        </button>
      </div>
      <div className="flex flex-col gap-4 p-4">
        <div role="group" aria-label={t('map.satelliteButton')} className="grid grid-cols-2 gap-2">
          {[
            ['real', t('map.realImage')],
            ['soil', t('map.soilMoisture')],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={layer === key}
              onClick={() => setLayer(key)}
              className={`ak-btn ${layer === key ? 'ak-btn-primary' : 'ak-btn-secondary'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="mx-auto w-full max-w-[32rem]">
          {layer === 'real' ? <RealImageryLayer lat={lat} lon={lon} /> : <SmapLayer lat={lat} lon={lon} />}
        </div>
      </div>
    </dialog>
  );
}
