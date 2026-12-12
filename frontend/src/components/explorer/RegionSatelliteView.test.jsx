import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearSentinelCache,
  decodeSmapSoilMoistureColor,
} from '../../utils/satelliteImagery.js';
import { fireEvent, render, screen, waitFor } from '../../test/render.jsx';
import RegionSatelliteView from './RegionSatelliteView.jsx';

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

afterEach(() => {
  clearSentinelCache();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('RegionSatelliteView — Imagem real recente e humidade do solo', () => {
  it('carrega imagem recente Sentinel-2 (10 m) próxima e alterna para NASA SMAP com legenda', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          features: [
            {
              id: 'S2B_MSIL2A_20261117T090149_R007_T33LWF_20261117T130612',
              properties: { datetime: '2026-11-17T09:01:49Z', 'eo:cloud_cover': 1.3 },
            },
          ],
        }),
      })),
    );

    render(
      <RegionSatelliteView
        regionName="Caála"
        provinceName="Huambo"
        feature={SAMPLE_FEATURE}
      />,
    );

    await waitFor(() => {
      const terrainImg = screen.getByRole('img', {
        name: /Fotografia aérea de satélite recente da região de Caála, Huambo/i,
      });
      expect(terrainImg).toHaveAttribute(
        'src',
        expect.stringContaining('planetarycomputer.microsoft.com/api/data/v1/item/bbox'),
      );
    });
    expect(screen.getByText(/Sentinel-2 \(10 m\) · 2026-11-17 · 1\.3% nuvens/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Humidade do solo (NASA)' }));
    const soilImg = screen.getByRole('img', {
      name: /Camada de humidade na zona da raiz via satélite NASA SMAP em Caála, Huambo/i,
    });
    expect(soilImg).toHaveAttribute('src', expect.stringContaining('SMAP_L4_Analyzed_Root_Zone_Soil_Moisture'));
    expect(screen.getByText('0,00')).toBeInTheDocument();
    expect(screen.getByText(/≥0,47 m³\/m³/i)).toBeInTheDocument();
  });

  it('usa Esri World Imagery próximo como fallback quando STAC não tem passagem recente', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({ features: [] }),
      })),
    );

    render(
      <RegionSatelliteView
        regionName="Bailundo"
        provinceName="Huambo"
        feature={SAMPLE_FEATURE}
      />,
    );

    await waitFor(() => {
      const terrainImg = screen.getByRole('img', {
        name: /Fotografia aérea de satélite recente da região de Bailundo, Huambo/i,
      });
      expect(terrainImg).toHaveAttribute('src', expect.stringContaining('World_Imagery'));
    });
    expect(screen.getByText(/Mosaico de satélite · Esri World Imagery/i)).toBeInTheDocument();
  });

  it('decodifica cores SMAP NASA na escala física m³/m³ ao pausar o rato', async () => {
    expect(decodeSmapSoilMoistureColor(255, 255, 0)).toMatchObject({ tier: 'low', moisture: 0.11 });
    expect(decodeSmapSoilMoistureColor(0, 146, 37)).toMatchObject({ tier: 'moderate', moisture: 0.25 });
    expect(decodeSmapSoilMoistureColor(0, 255, 255)).toMatchObject({ tier: 'high', moisture: 0.35 });
    expect(decodeSmapSoilMoistureColor(0, 0, 241)).toMatchObject({ tier: 'veryHigh', moisture: 0.48 });
    expect(decodeSmapSoilMoistureColor(0, 0, 0, 0)).toMatchObject({ tier: 'nodata', moisture: null });

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ({
      clearRect: vi.fn(),
      drawImage: vi.fn(),
      getImageData: vi.fn(() => ({ data: new Uint8ClampedArray([0, 146, 37, 255]) })),
    }));

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        status: 200,
        json: async () => ({ features: [] }),
      })),
    );

    render(
      <RegionSatelliteView
        regionName="Caála"
        provinceName="Huambo"
        feature={SAMPLE_FEATURE}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Humidade do solo (NASA)' }));
    const soilImg = screen.getByRole('img', {
      name: /Camada de humidade na zona da raiz via satélite NASA SMAP em Caála, Huambo/i,
    });
    fireEvent.load(soilImg);

    const mapSurface = soilImg.parentElement;
    fireEvent.mouseMove(mapSurface, { clientX: 100, clientY: 100 });

    const tooltip = screen.getByRole('status');
    expect(tooltip).toHaveTextContent(/Humidade volumétrica moderada/i);
    expect(tooltip).toHaveTextContent(/0,25 m³\/m³/i);

    fireEvent.mouseLeave(mapSurface);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    // Mobile narrow container docks readout card cleanly below map with dismiss button
    vi.spyOn(mapSurface, 'getBoundingClientRect').mockReturnValue({
      width: 340,
      height: 234,
      left: 0,
      top: 0,
      right: 340,
      bottom: 234,
      x: 0,
      y: 0,
      toJSON: () => {},
    });
    fireEvent.click(mapSurface, { clientX: 170, clientY: 120 });
    expect(screen.getByRole('status')).toHaveTextContent(/Humidade volumétrica moderada/i);
    fireEvent.click(screen.getByRole('button', { name: /Fechar leitura da cor/i }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
