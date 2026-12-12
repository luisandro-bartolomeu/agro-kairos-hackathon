import { describe, expect, it } from 'vitest';
import {
  buildEsriSatelliteUrl,
  buildNasaSmapMoistureUrl,
  computeEquirectangularBox,
  projectToEquirectangularPath,
} from './satelliteImagery.js';

const SAMPLE_FEATURE = {
  type: 'Feature',
  properties: { nome: 'Caála' },
  geometry: {
    type: 'Polygon',
    coordinates: [
      [
        [15.4, -13.0],
        [15.8, -13.0],
        [15.8, -12.7],
        [15.4, -12.7],
        [15.4, -13.0],
      ],
    ],
  },
};

describe('satelliteImagery', () => {
  it('computes an EPSG:4326 bounding box preserving aspect ratio and center', () => {
    const bbox = computeEquirectangularBox(SAMPLE_FEATURE, { width: 640, height: 440 });
    expect(bbox.centerLat).toBe(-12.85);
    expect(bbox.centerLon).toBe(15.6);
    const ratio = (bbox.maxLon - bbox.minLon) / (bbox.maxLat - bbox.minLat);
    expect(ratio).toBeCloseTo(640 / 440, 2);
  });

  it('projects polygon coordinates into SVG path aligned with the bounding box', () => {
    const bbox = { minLon: 15.0, maxLon: 16.0, minLat: -13.0, maxLat: -12.0 };
    const path = projectToEquirectangularPath(SAMPLE_FEATURE.geometry, bbox, 640, 440);
    expect(path).toContain('M');
    expect(path).toContain('Z');
  });

  it('builds valid Esri World Imagery and NASA GIBS SMAP URLs', () => {
    const bbox = { minLon: 15.2, maxLon: 16.0, minLat: -13.1, maxLat: -12.5 };
    const esriUrl = buildEsriSatelliteUrl(bbox);
    const smapUrl = buildNasaSmapMoistureUrl(bbox);

    expect(esriUrl).toContain('World_Imagery/MapServer/export');
    expect(esriUrl).toContain('bboxSR=4326');
    expect(smapUrl).toContain('gibs.earthdata.nasa.gov/wms/epsg4326');
    expect(smapUrl).toContain('SMAP_L4_Analyzed_Root_Zone_Soil_Moisture');
  });
});
