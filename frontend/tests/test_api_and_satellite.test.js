/**
 * AC-F03 (Mapa & Decoder SMAP) · AC-F08 (Erros RFC 9457 + X-Correlation-ID)
 *
 * CONTRATO DO DECODER SMAP (caixa-preta, descoberto por nome de export em qualquer
 * módulo de frontend/src, excepto main.jsx):
 *   - `decodeSmapRgb(r, g, b, a = 255)` OU `decodeSmapRgb([r, g, b, a?])` →
 *       { value: number (m³/m³, 0.00–0.70), unit: 'm³/m³', classKey: 'veryLow'|'low'|<meio>|'high'|'veryHigh' }
 *       ou `null` para pixel transparente / sem dado (alpha 0).
 *   - `SMAP_COLORMAP`: array ordenado de { rgb: [r, g, b], value: number } que reproduz a
 *       paleta oficial NASA GIBS SMAP L4 (seco → húmido), valores crescentes em m³/m³.
 */
/* global mockApi */
import { describe, it, expect, beforeAll } from 'vitest';
import {
  renderAt, findControl, chooseOption, realOptions, fillAndSubmitConsulta,
  LABELS, screen, within, waitFor, visibleText,
} from './helpers.js';

// ---------------------------------------------------------------------------
// Descoberta do decoder SMAP
// ---------------------------------------------------------------------------
const modules = import.meta.glob(['../src/**/*.{js,jsx,ts,tsx}', '!../src/main.{js,jsx,ts,tsx}', '!../src/**/*.test.*']);

async function findExport(name) {
  for (const [path, load] of Object.entries(modules)) {
    if (/\/(main)\.(j|t)sx?$/.test(path)) continue;
    let mod;
    try { mod = await load(); } catch { continue; }
    if (mod && name in mod) return mod[name];
  }
  return undefined;
}

function callDecoder(decode, rgba) {
  const [r, g, b, a = 255] = rgba;
  // Aceita ambas as assinaturas documentadas.
  return decode.length >= 3 ? decode(r, g, b, a) : decode([r, g, b, a]);
}

const CLASS_ORDER_CANDIDATES = [
  ['veryLow', 'low', 'medium', 'high', 'veryHigh'],
  ['veryLow', 'low', 'moderate', 'high', 'veryHigh'],
];

// ---------------------------------------------------------------------------
// AC-F03 — Decoder físico NASA SMAP L4 (RGB → m³/m³)
// ---------------------------------------------------------------------------
describe('AC-F03 · Decoder SMAP L4 RGB → m³/m³', () => {
  let decodeSmapRgb;
  let SMAP_COLORMAP;

  beforeAll(async () => {
    decodeSmapRgb = await findExport('decodeSmapRgb');
    SMAP_COLORMAP = await findExport('SMAP_COLORMAP');
  });

  it('exporta decodeSmapRgb e SMAP_COLORMAP', () => {
    expect(typeof decodeSmapRgb).toBe('function');
    expect(Array.isArray(SMAP_COLORMAP)).toBe(true);
    expect(SMAP_COLORMAP.length).toBeGreaterThanOrEqual(5);
  });

  it('a paleta é ordenada seco→húmido e cobre o intervalo físico 0.00–0.70 m³/m³', () => {
    const values = SMAP_COLORMAP.map((e) => e.value);
    values.forEach((v) => {
      expect(Number.isFinite(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(0.7);
    });
    for (let i = 1; i < values.length; i += 1) expect(values[i]).toBeGreaterThan(values[i - 1]);
    expect(values[0]).toBeLessThanOrEqual(0.1);
    expect(values[values.length - 1]).toBeGreaterThanOrEqual(0.5);
    SMAP_COLORMAP.forEach((e) => {
      expect(e.rgb).toHaveLength(3);
      e.rgb.forEach((c) => expect(Number.isInteger(c) && c >= 0 && c <= 255).toBe(true));
    });
  });

  it('cada cor oficial da paleta é descodificada no seu valor exacto, em m³/m³', () => {
    SMAP_COLORMAP.forEach(({ rgb, value }) => {
      const out = callDecoder(decodeSmapRgb, rgb);
      expect(out).not.toBeNull();
      expect(out.unit).toBe('m³/m³');
      expect(out.value).toBeCloseTo(value, 3);
    });
  });

  it('cores próximas (ruído de compressão ±3) são aproximadas à entrada mais próxima', () => {
    SMAP_COLORMAP.forEach(({ rgb, value }) => {
      const noisy = rgb.map((c, i) => Math.max(0, Math.min(255, c + (i === 1 ? -3 : 2))));
      const out = callDecoder(decodeSmapRgb, noisy);
      expect(out).not.toBeNull();
      expect(out.value).toBeCloseTo(value, 2);
    });
  });

  it('pixel transparente (sem dado) → null, nunca um valor inventado', () => {
    const [first] = SMAP_COLORMAP;
    expect(callDecoder(decodeSmapRgb, [...first.rgb, 0])).toBeNull();
    expect(callDecoder(decodeSmapRgb, [0, 0, 0, 0])).toBeNull();
  });

  it('classe veryLow no extremo seco, veryHigh no extremo húmido e monotonia das classes', () => {
    const outs = SMAP_COLORMAP.map(({ rgb }) => callDecoder(decodeSmapRgb, rgb));
    expect(outs[0].classKey).toBe('veryLow');
    expect(outs[outs.length - 1].classKey).toBe('veryHigh');

    const keys = outs.map((o) => o.classKey);
    const order = CLASS_ORDER_CANDIDATES.find((o) => keys.every((k) => o.includes(k)));
    expect(order, `classes inesperadas: ${[...new Set(keys)].join(', ')}`).toBeDefined();
    const idx = keys.map((k) => order.indexOf(k));
    for (let i = 1; i < idx.length; i += 1) expect(idx[i]).toBeGreaterThanOrEqual(idx[i - 1]);
  });

  it('valores devolvidos ficam sempre no intervalo 0.00–0.70 (nunca %)', () => {
    for (let r = 0; r <= 255; r += 51) {
      for (let g = 0; g <= 255; g += 51) {
        for (let b = 0; b <= 255; b += 51) {
          const out = callDecoder(decodeSmapRgb, [r, g, b, 255]);
          if (out === null) continue;
          expect(out.value).toBeGreaterThanOrEqual(0);
          expect(out.value).toBeLessThanOrEqual(0.7);
          expect(out.unit).toBe('m³/m³');
        }
      }
    }
  });
});

// ---------------------------------------------------------------------------
// AC-F03 — Botão único de satélite no /mapa + legenda SMAP
// ---------------------------------------------------------------------------
const SAT_BUTTON_RE = /imagem real|solo|real image|soil/i;

describe('AC-F03 · /mapa com botão único de imagem real / solo', () => {
  it('liga os seletores a /api/v1/map-overview com cultura, data, província e lang', async () => {
    await renderAt('/mapa');
    await waitFor(() => expect(mockApi.callsTo('/api/v1/map-overview', 'GET').length).toBeGreaterThan(0));
    const [call] = mockApi.callsTo('/api/v1/map-overview');
    expect(call.query.get('cultura')).toBeTruthy();
    expect(call.query.get('data_consulta')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(call.query.get('provincia')).toBeTruthy();
    expect(call.query.get('lang')).toBe('pt');
  });

  it('desenha as 3 províncias e os municípios da província selecionada em SVG nativo', async () => {
    await renderAt('/mapa');
    await waitFor(() => expect(mockApi.callsTo('/api/v1/map-overview').length).toBeGreaterThan(0));
    const main = screen.getByRole('main');
    await waitFor(() => expect(main.querySelector('svg path, svg polygon')).not.toBeNull());
    const text = visibleText(main);
    ['Huambo', 'Bié', 'Huíla'].forEach((p) => expect(text).toContain(p));
    expect(main.querySelector('canvas.leaflet-container, .leaflet-container, .mapboxgl-map')).toBeNull();
  });

  it('tem exactamente 1 botão de imagem real / solo, também após mudar de província', async () => {
    const { user } = await renderAt('/mapa');
    const main = screen.getByRole('main');
    await waitFor(() => expect(within(main).getAllByRole('button', { name: SAT_BUTTON_RE })).toHaveLength(1));
    await chooseOption(user, LABELS.provincia, 'Huíla');
    await waitFor(() => expect(within(main).getAllByRole('button', { name: SAT_BUTTON_RE })).toHaveLength(1));
  });

  it('o botão abre o painel com camada SMAP e legenda em m³/m³ (Muito Seco … Muito Húmido)', async () => {
    const { user } = await renderAt('/mapa');
    const main = screen.getByRole('main');
    const btn = await within(main).findByRole('button', { name: SAT_BUTTON_RE });
    await user.click(btn);

    // Alternância imagem real ↔ humidade do solo.
    const soilToggle = await screen.findByRole('button', { name: /humidade do solo|soil moisture|smap/i });
    await user.click(soilToggle);

    await waitFor(() => {
      const text = visibleText(document.body);
      expect(text).toContain('m³/m³');
      expect(text).toMatch(/muito seco/i);
      expect(text).toMatch(/muito h[úu]mido/i);
      expect(text).not.toMatch(/\d+\s*%\s*(de\s*)?humidade/i);
    });
  });
});

// ---------------------------------------------------------------------------
// AC-F08 — X-Correlation-ID + ProblemDetails (422 / 429 / rede)
// ---------------------------------------------------------------------------
describe('AC-F08 · X-Correlation-ID em todos os pedidos à API', () => {
  it('envia X-Correlation-ID não vazio em todos os pedidos (catálogos, evaluate, advisory)', async () => {
    const { user } = await renderAt('/consulta');
    await fillAndSubmitConsulta(user);
    await waitFor(() => expect(mockApi.callsTo('/api/v1/advisory', 'POST').length).toBeGreaterThan(0));

    const apiCalls = mockApi.calls.filter((c) => c.path.includes('/api/v1/'));
    expect(apiCalls.length).toBeGreaterThan(0);
    apiCalls.forEach((c) => {
      expect(c.correlationId, `sem X-Correlation-ID em ${c.method} ${c.path}`).toBeTruthy();
      expect(c.correlationId).toMatch(/^[A-Za-z0-9._:-]{8,128}$/);
    });
  });

  it('nunca envia segredos nem chaves LLM nos headers', async () => {
    const { user } = await renderAt('/consulta');
    await fillAndSubmitConsulta(user);
    await waitFor(() => expect(mockApi.callsTo('/api/v1/evaluate').length).toBeGreaterThan(0));
    mockApi.calls.forEach((c) => {
      const keys = Object.keys(c.headers);
      expect(keys).not.toContain('authorization');
      keys.forEach((k) => expect(k).not.toMatch(/api[-_]?key|gemini|openai|secret|token/i));
    });
  });
});

describe('AC-F08 · Erros RFC 9457 ProblemDetails', () => {
  it('422 → mostra o `detail` do ProblemDetails num alerta acessível', async () => {
    const detail = 'O município indicado não pertence à província selecionada.';
    const p = (req) => mockApi.problem(422, detail, { instance: req.path });
    mockApi.on('/api/v1/evaluate', p);
    mockApi.on('/api/v1/advisory', p);

    const { user } = await renderAt('/consulta');
    await fillAndSubmitConsulta(user);

    const alert = await screen.findByRole('alert');
    await waitFor(() => expect(alert).toHaveTextContent(detail));
    expect(visibleText()).not.toMatch(/FAVORAVEL|Favorável/);
  });

  it('429 com Retry-After: 30 → avisa para aguardar 30 segundos', async () => {
    const p = (req) => mockApi.problem(429, 'Demasiados pedidos.', {
      instance: req.path,
      headers: { 'Retry-After': '30', 'X-RateLimit-Limit': '20', 'X-RateLimit-Remaining': '0' },
    });
    mockApi.on('/api/v1/evaluate', p);
    mockApi.on('/api/v1/advisory', p);

    const { user } = await renderAt('/consulta');
    await fillAndSubmitConsulta(user);

    const alert = await screen.findByRole('alert');
    await waitFor(() => expect(alert.textContent).toMatch(/30\s*(s\b|seg|segundos|seconds)/i));
  });

  it('falha de rede → alerta recuperável (tentar novamente) e sem crash', async () => {
    const { user } = await renderAt('/consulta');
    await findControl(LABELS.provincia);
    mockApi.on('/api/v1/evaluate', () => new TypeError('Failed to fetch'));
    mockApi.on('/api/v1/advisory', () => new TypeError('Failed to fetch'));
    await fillAndSubmitConsulta(user);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent.trim().length).toBeGreaterThan(0);
    const retry = await screen.findByRole('button', { name: /tentar novamente|repetir|retry|try again/i });

    // Recuperação: a rede volta e o pedido repetido tem sucesso.
    mockApi.reset();
    await user.click(retry);
    await waitFor(() => expect(mockApi.callsTo('/api/v1/evaluate', 'POST').length).toBeGreaterThan(0));
    await waitFor(() => expect(visibleText()).toMatch(/82\s*\/\s*100/));
  });

  it('sem rede desde o arranque → catálogos embutidos (3 províncias, 11 municípios do Huambo, 5 culturas)', async () => {
    mockApi.setOffline(true);
    const { user } = await renderAt('/consulta');

    const prov = await findControl(LABELS.provincia);
    await waitFor(() => {
      const names = realOptions(prov).map((o) => o.textContent.trim());
      ['Huambo', 'Bié', 'Huíla'].forEach((p) => expect(names).toContain(p));
    });
    await chooseOption(user, LABELS.provincia, 'Huambo');
    const muni = await findControl(LABELS.municipio);
    await waitFor(() => expect(realOptions(muni)).toHaveLength(11));
    const crop = await findControl(LABELS.cultura);
    await waitFor(() => expect(realOptions(crop)).toHaveLength(5));

    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});
