export const SMAP_UNIT = 'm³/m³';
export const SMAP_MIN = 0;
export const SMAP_MAX = 0.7;

export const SMAP_COLORMAP = Object.freeze([
  Object.freeze({ value: 0.0, rgb: Object.freeze([255, 162, 0]) }),
  Object.freeze({ value: 0.113, rgb: Object.freeze([255, 235, 20]) }),
  Object.freeze({ value: 0.234, rgb: Object.freeze([60, 190, 75]) }),
  Object.freeze({ value: 0.35, rgb: Object.freeze([0, 205, 220]) }),
  Object.freeze({ value: 0.471, rgb: Object.freeze([30, 110, 235]) }),
  Object.freeze({ value: 0.59, rgb: Object.freeze([20, 40, 150]) }),
  Object.freeze({ value: 0.7, rgb: Object.freeze([150, 150, 160]) }),
]);

export const SMAP_CLASSES = Object.freeze([
  { key: 'veryLow', max: 0.1 },
  { key: 'low', max: 0.2 },
  { key: 'medium', max: 0.32 },
  { key: 'high', max: 0.5 },
  { key: 'veryHigh', max: Infinity },
]);

const SNAP_DISTANCE = 14;
const MAX_DISTANCE = 90;
const MIN_ALPHA = 16;

function dist2(a, b) {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return dr * dr + dg * dg + db * db;
}

function projectOnSegment(p, a, b) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len2 = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2];
  if (len2 === 0) return { t: 0, d2: dist2(p, a) };
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ab[0] + (p[1] - a[1]) * ab[1] + (p[2] - a[2]) * ab[2]) / len2));
  const q = [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t];
  return { t, d2: dist2(p, q) };
}

export function classifySoilMoisture(value) {
  if (!Number.isFinite(value)) return null;
  return SMAP_CLASSES.find((c) => value <= c.max).key;
}

function round3(n) {
  return Math.round(n * 1000) / 1000;
}

export function decodeSmapSoilMoistureColor(r, g, b, a = 255) {
  if ([r, g, b].some((c) => !Number.isFinite(c))) return null;
  if (!Number.isFinite(a) || a < MIN_ALPHA) return null;
  const p = [r, g, b];

  let nearest = null;
  for (const stop of SMAP_COLORMAP) {
    const d2 = dist2(p, stop.rgb);
    if (!nearest || d2 < nearest.d2) nearest = { stop, d2 };
  }

  let value;
  let bestD2;
  if (Math.sqrt(nearest.d2) <= SNAP_DISTANCE) {
    value = nearest.stop.value;
    bestD2 = nearest.d2;
  } else {
    let best = null;
    for (let i = 0; i < SMAP_COLORMAP.length - 1; i += 1) {
      const from = SMAP_COLORMAP[i];
      const to = SMAP_COLORMAP[i + 1];
      const { t, d2 } = projectOnSegment(p, from.rgb, to.rgb);
      if (!best || d2 < best.d2) best = { d2, value: from.value + (to.value - from.value) * t };
    }
    value = best.value;
    bestD2 = best.d2;
  }

  if (Math.sqrt(bestD2) > MAX_DISTANCE) return null;

  const moisture = round3(Math.min(SMAP_MAX, Math.max(SMAP_MIN, value)));
  const tier = classifySoilMoisture(moisture);
  return {
    moisture,
    value: moisture,
    unit: SMAP_UNIT,
    tier,
    classKey: tier,
    rgb: [r, g, b],
  };
}

export function decodeSmapRgb(r, g, b, a = 255) {
  if (Array.isArray(r) || ArrayBuffer.isView(r)) {
    const [rr, gg, bb, aa = 255] = r;
    return decodeSmapSoilMoistureColor(rr, gg, bb, aa);
  }
  return decodeSmapSoilMoistureColor(r, g, b, a);
}

export function sampleCanvasMoisture(canvas, x, y) {
  const ctx = canvas?.getContext?.('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const px = Math.max(0, Math.min(canvas.width - 1, Math.round(x)));
  const py = Math.max(0, Math.min(canvas.height - 1, Math.round(y)));
  try {
    const { data } = ctx.getImageData(px, py, 1, 1);
    return decodeSmapRgb(data[0], data[1], data[2], data[3]);
  } catch {
    return null;
  }
}

export function smapLegendStops() {
  return SMAP_COLORMAP.map(({ value, rgb }) => ({
    value,
    color: `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`,
    classKey: classifySoilMoisture(value),
  }));
}

export function smapLegendGradient() {
  const stops = SMAP_COLORMAP.map(({ value, rgb }) => `rgb(${rgb.join(',')}) ${Math.round((value / SMAP_MAX) * 100)}%`);
  return `linear-gradient(90deg, ${stops.join(', ')})`;
}

export const SENTINEL_SPAN_DEG = 0.035;
export const SMAP_SPAN_DEG = 0.6;
export const IMAGE_SIZE_PX = 768;

export function bboxAround(lat, lon, spanDeg = SENTINEL_SPAN_DEG) {
  const half = spanDeg / 2;
  return { minLon: lon - half, minLat: lat - half, maxLon: lon + half, maxLat: lat + half };
}

function isoDay(date) {
  return date.toISOString().slice(0, 10);
}

export function esriWorldImageryUrl(lat, lon, { spanDeg = SENTINEL_SPAN_DEG, size = IMAGE_SIZE_PX } = {}) {
  const b = bboxAround(lat, lon, spanDeg);
  const params = new URLSearchParams({
    bbox: `${b.minLon},${b.minLat},${b.maxLon},${b.maxLat}`,
    bboxSR: '4326',
    imageSR: '4326',
    size: `${size},${size}`,
    format: 'jpg',
    f: 'image',
  });
  return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?${params.toString()}`;
}

export function smapDateFor(reference = new Date()) {
  const d = new Date(reference);
  d.setUTCDate(d.getUTCDate() - 4);
  return isoDay(d);
}

export function gibsSmapWmsUrl(lat, lon, { date = smapDateFor(), spanDeg = SMAP_SPAN_DEG, size = IMAGE_SIZE_PX } = {}) {
  const b = bboxAround(lat, lon, spanDeg);
  const params = new URLSearchParams({
    SERVICE: 'WMS',
    REQUEST: 'GetMap',
    VERSION: '1.3.0',
    LAYERS: 'SMAP_L4_Analyzed_Root_Zone_Soil_Moisture',
    STYLES: '',
    CRS: 'EPSG:4326',
    BBOX: `${b.minLat},${b.minLon},${b.maxLat},${b.maxLon}`,
    WIDTH: String(size),
    HEIGHT: String(size),
    FORMAT: 'image/png',
    TRANSPARENT: 'TRUE',
    TIME: date,
  });
  return `https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?${params.toString()}`;
}

const STAC_SEARCH_URL = 'https://planetarycomputer.microsoft.com/api/stac/v1/search';
const sceneCache = new Map();

export async function findSentinelScene(lat, lon, { signal, days = 120, maxCloud = 25, now = new Date() } = {}) {
  const key = `${lat.toFixed(3)},${lon.toFixed(3)}`;
  if (sceneCache.has(key)) return sceneCache.get(key);

  const end = new Date(now);
  const start = new Date(now);
  start.setUTCDate(start.getUTCDate() - days);
  const b = bboxAround(lat, lon, SENTINEL_SPAN_DEG);

  const response = await fetch(STAC_SEARCH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      collections: ['sentinel-2-l2a'],
      bbox: [b.minLon, b.minLat, b.maxLon, b.maxLat],
      datetime: `${start.toISOString()}/${end.toISOString()}`,
      query: { 'eo:cloud_cover': { lt: maxCloud } },
      sortby: [{ field: 'properties.datetime', direction: 'desc' }],
      limit: 1,
    }),
  });
  if (!response.ok) throw new Error(`stac ${response.status}`);
  const data = await response.json();
  const item = data?.features?.[0];
  if (!item) return null;

  const params = new URLSearchParams({
    collection: 'sentinel-2-l2a',
    item: item.id,
    assets: 'visual',
    asset_bidx: 'visual|1,2,3',
    nodata: '0',
    format: 'png',
  });
  const scene = {
    source: 'sentinel-2',
    id: item.id,
    date: String(item.properties?.datetime ?? '').slice(0, 10),
    cloudCover: Number(item.properties?.['eo:cloud_cover'] ?? NaN),
    imageUrl: `https://planetarycomputer.microsoft.com/api/data/v1/item/crop/${b.minLon},${b.minLat},${b.maxLon},${b.maxLat}/${IMAGE_SIZE_PX}x${IMAGE_SIZE_PX}.png?${params.toString()}`,
  };
  sceneCache.set(key, scene);
  return scene;
}

export async function resolveRealImagery(lat, lon, { signal } = {}) {
  try {
    const scene = await findSentinelScene(lat, lon, { signal });
    if (scene) return { ...scene, isFallback: false };
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
  }
  return {
    source: 'esri',
    id: null,
    date: null,
    cloudCover: null,
    imageUrl: esriWorldImageryUrl(lat, lon),
    isFallback: true,
  };
}
