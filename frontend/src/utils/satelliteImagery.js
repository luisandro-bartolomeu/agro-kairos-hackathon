import { computeBoundingBox } from './geoProjection.js';

const STAC_SEARCH_URL = 'https://planetarycomputer.microsoft.com/api/stac/v1/search';
const sentinelCache = new Map();

export function clearSentinelCache() {
  sentinelCache.clear();
}

/**
 * Computes a close-up ~3.5 km EPSG:4326 bounding box around a given [lat, lon] point
 * so real agricultural fields, rivers, and roads are clearly visible at 10 m resolution.
 */
export function computeCloseUpBox(
  lat,
  lon,
  { spanLon = 0.035, width = 640, height = 440 } = {},
) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const spanLat = spanLon * (height / width);
  return {
    minLon: Number((lon - spanLon / 2).toFixed(5)),
    maxLon: Number((lon + spanLon / 2).toFixed(5)),
    minLat: Number((lat - spanLat / 2).toFixed(5)),
    maxLat: Number((lat + spanLat / 2).toFixed(5)),
    centerLat: Number(lat.toFixed(4)),
    centerLon: Number(lon.toFixed(4)),
  };
}

/**
 * Fetches the clearest recent Sentinel-2 L2A (10 m/px) satellite pass over [lat, lon]
 * via Microsoft Planetary Computer STAC and builds a close-up cropped JPEG URL.
 */
export async function fetchLatestSentinel2Crop({
  lat,
  lon,
  bbox,
  width = 640,
  height = 440,
  signal,
}) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !bbox) return null;
  const cacheKey = `${lat.toFixed(3)},${lon.toFixed(3)}|${bbox.minLon},${bbox.minLat}`;
  if (sentinelCache.has(cacheKey)) {
    return sentinelCache.get(cacheKey);
  }

  try {
    const response = await fetch(STAC_SEARCH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        collections: ['sentinel-2-l2a'],
        intersects: { type: 'Point', coordinates: [lon, lat] },
        limit: 6,
      }),
    });
    if (!response.ok) return null;
    const payload = await response.json();
    const features = Array.isArray(payload?.features) ? payload.features : [];
    if (features.length === 0) return null;

    // Pick the most recent pass with < 25% cloud cover, or the clearest among the latest passes
    const sorted = [...features].sort((a, b) =>
      String(b?.properties?.datetime ?? '').localeCompare(String(a?.properties?.datetime ?? '')),
    );
    const chosen =
      sorted.find((item) => Number(item?.properties?.['eo:cloud_cover'] ?? 100) < 25) ??
      sorted.reduce((best, cur) =>
        Number(cur?.properties?.['eo:cloud_cover'] ?? 100) <
        Number(best?.properties?.['eo:cloud_cover'] ?? 100)
          ? cur
          : best,
      );

    if (!chosen?.id) return null;
    const box = `${bbox.minLon},${bbox.minLat},${bbox.maxLon},${bbox.maxLat}`;
    const url =
      `https://planetarycomputer.microsoft.com/api/data/v1/item/bbox/${encodeURIComponent(box)}/${width}x${height}.jpg` +
      `?collection=sentinel-2-l2a&item=${encodeURIComponent(chosen.id)}&assets=visual`;

    const result = {
      url,
      captureIso: String(chosen.properties?.datetime ?? '').slice(0, 10),
      cloudCoverPct:
        chosen.properties?.['eo:cloud_cover'] !== undefined
          ? Math.round(Number(chosen.properties['eo:cloud_cover']) * 10) / 10
          : null,
      source: 'sentinel2',
    };
    sentinelCache.set(cacheKey, result);
    return result;
  } catch {
    return null;
  }
}

/**
 * Computes an EPSG:4326 bounding box matching the requested image aspect ratio (width / height)
 * with generous padding around the selected municipality or province feature.
 */
export function computeEquirectangularBox(
  feature,
  { width = 640, height = 440, paddingRatio = 0.24, minSpanDeg = 0.18 } = {},
) {
  if (!feature?.geometry) return null;
  const raw = computeBoundingBox([feature]);
  if (!Number.isFinite(raw.minLon) || !Number.isFinite(raw.minLat)) return null;

  const centerLon = (raw.minLon + raw.maxLon) / 2;
  const centerLat = (raw.minLat + raw.maxLat) / 2;

  let spanLon = Math.max((raw.maxLon - raw.minLon) * (1 + paddingRatio), minSpanDeg);
  let spanLat = Math.max((raw.maxLat - raw.minLat) * (1 + paddingRatio), minSpanDeg * (height / width));

  const targetRatio = width / height;
  if (spanLon / spanLat < targetRatio) {
    spanLon = spanLat * targetRatio;
  } else {
    spanLat = spanLon / targetRatio;
  }

  return {
    minLon: Number((centerLon - spanLon / 2).toFixed(5)),
    maxLon: Number((centerLon + spanLon / 2).toFixed(5)),
    minLat: Number((centerLat - spanLat / 2).toFixed(5)),
    maxLat: Number((centerLat + spanLat / 2).toFixed(5)),
    centerLat: Number(centerLat.toFixed(4)),
    centerLon: Number(centerLon.toFixed(4)),
  };
}

/**
 * Computes a tight close-up bounding box (e.g. ~700m or ~3km across) centered on the
 * selected municipality/province so real soil, trees, and farm plots are clearly visible.
 */
export function computeFocusedBox(
  feature,
  { spanLon = 0.0065, width = 640, height = 440 } = {},
) {
  if (!feature?.geometry) return null;
  const raw = computeBoundingBox([feature]);
  if (!Number.isFinite(raw.minLon) || !Number.isFinite(raw.minLat)) return null;

  const centerLon = (raw.minLon + raw.maxLon) / 2;
  const centerLat = (raw.minLat + raw.maxLat) / 2;
  const spanLat = spanLon * (height / width);

  return {
    minLon: Number((centerLon - spanLon / 2).toFixed(5)),
    maxLon: Number((centerLon + spanLon / 2).toFixed(5)),
    minLat: Number((centerLat - spanLat / 2).toFixed(5)),
    maxLat: Number((centerLat + spanLat / 2).toFixed(5)),
    centerLat: Number(centerLat.toFixed(4)),
    centerLon: Number(centerLon.toFixed(4)),
  };
}

export const SATELLITE_SECTORS = Object.freeze([
  { id: 'nw', col: 0, row: 0 },
  { id: 'n', col: 1, row: 0 },
  { id: 'ne', col: 2, row: 0 },
  { id: 'sw', col: 0, row: 1 },
  { id: 's', col: 1, row: 1 },
  { id: 'se', col: 2, row: 1 },
]);

export function getSectorCoordinates(bbox, sector) {
  if (!bbox || !sector) return null;
  const colWidth = (bbox.maxLon - bbox.minLon) / 3;
  const rowHeight = (bbox.maxLat - bbox.minLat) / 2;
  const lon = bbox.minLon + (sector.col + 0.5) * colWidth;
  const lat = bbox.maxLat - (sector.row + 0.5) * rowHeight;
  return {
    lat: Number(lat.toFixed(4)),
    lon: Number(lon.toFixed(4)),
  };
}

/**
 * Projects a GeoJSON Polygon/MultiPolygon directly into an SVG coordinate space that aligns
 * 1:1 with EPSG:4326 bounding-box images from Esri World Imagery and NASA GIBS WMS.
 */
export function projectToEquirectangularPath(geometry, bbox, width = 640, height = 440) {
  if (!geometry || !bbox) return '';
  const spanLon = Math.max(bbox.maxLon - bbox.minLon, 1e-5);
  const spanLat = Math.max(bbox.maxLat - bbox.minLat, 1e-5);
  const polys = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates ?? [];

  const parts = [];
  for (const rings of polys) {
    for (const ring of rings) {
      if (!ring || ring.length < 2) continue;
      const cmds = ring.map(([lon, lat], idx) => {
        const x = ((lon - bbox.minLon) / spanLon) * width;
        const y = ((bbox.maxLat - lat) / spanLat) * height;
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      });
      parts.push(`${cmds.join(' ')} Z`);
    }
  }
  return parts.join(' ');
}

export function buildEsriSatelliteUrl(bbox, { width = 640, height = 440 } = {}) {
  const box = `${bbox.minLon},${bbox.minLat},${bbox.maxLon},${bbox.maxLat}`;
  return (
    `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export` +
    `?bbox=${encodeURIComponent(box)}&bboxSR=4326&imageSR=4326&size=${width},${height}&format=jpg&f=image`
  );
}

export function buildNasaSmapMoistureUrl(bbox, { width = 640, height = 440 } = {}) {
  const box = `${bbox.minLon},${bbox.minLat},${bbox.maxLon},${bbox.maxLat}`;
  return (
    `https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi` +
    `?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1` +
    `&LAYERS=SMAP_L4_Analyzed_Root_Zone_Soil_Moisture&STYLES=` +
    `&FORMAT=image/png&TRANSPARENT=TRUE` +
    `&BBOX=${encodeURIComponent(box)}&WIDTH=${width}&HEIGHT=${height}&SRS=EPSG:4326`
  );
}

/**
 * Official NASA GIBS colormap stops for SMAP_L4_Analyzed_Root_Zone_Soil_Moisture (m³/m³).
 */
const SMAP_COLOR_STOPS = [
  { r: 255, g: 162, b: 0, val: 0.0 },
  { r: 255, g: 255, b: 0, val: 0.113 },
  { r: 0, g: 130, b: 0, val: 0.234 },
  { r: 0, g: 255, b: 255, val: 0.35 },
  { r: 0, g: 0, b: 255, val: 0.471 },
  { r: 0, g: 0, b: 100, val: 0.59 },
  { r: 80, g: 80, b: 80, val: 0.7 },
];

export function classifySmapMoistureTier(moisture) {
  if (!Number.isFinite(moisture)) return 'nodata';
  if (moisture < 0.1) return 'veryLow';
  if (moisture < 0.18) return 'low';
  if (moisture < 0.35) return 'moderate';
  if (moisture < 0.47) return 'high';
  return 'veryHigh';
}

/**
 * Decodes an [r, g, b, alpha] pixel from the NASA GIBS SMAP L4 layer back into
 * volumetric root-zone soil water content (m³/m³) along NASA's official colormap.
 */
export function decodeSmapSoilMoistureColor(r, g, b, alpha = 255) {
  if (alpha < 16) {
    return { moisture: null, tier: 'nodata', rgb: null };
  }

  let bestDistSq = Infinity;
  let bestVal = 0;

  for (let i = 0; i < SMAP_COLOR_STOPS.length - 1; i += 1) {
    const a = SMAP_COLOR_STOPS[i];
    const c = SMAP_COLOR_STOPS[i + 1];
    const dr = c.r - a.r;
    const dg = c.g - a.g;
    const db = c.b - a.b;
    const lenSq = dr * dr + dg * dg + db * db;
    const t =
      lenSq > 0
        ? Math.max(0, Math.min(1, ((r - a.r) * dr + (g - a.g) * dg + (b - a.b) * db) / lenSq))
        : 0;
    const pr = a.r + t * dr;
    const pg = a.g + t * dg;
    const pb = a.b + t * db;
    const distSq = (r - pr) ** 2 + (g - pg) ** 2 + (b - pb) ** 2;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestVal = a.val + t * (c.val - a.val);
    }
  }

  const moisture = Math.round(bestVal * 100) / 100;
  return {
    moisture,
    tier: classifySmapMoistureTier(moisture),
    rgb: `rgb(${r}, ${g}, ${b})`,
  };
}

export function sampleSoilMoistureAtNormalizedPoint(canvas, nx, ny) {
  if (!canvas) return null;
  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const px = Math.max(0, Math.min(canvas.width - 1, Math.floor(nx * canvas.width)));
    const py = Math.max(0, Math.min(canvas.height - 1, Math.floor(ny * canvas.height)));
    const [r, g, b, a] = ctx.getImageData(px, py, 1, 1).data;
    return decodeSmapSoilMoistureColor(r, g, b, a);
  } catch {
    return null;
  }
}
