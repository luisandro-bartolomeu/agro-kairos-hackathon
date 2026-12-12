/**
 * AgroKairos — Setup global da suíte caixa-preta do Frontend (Onda 2 · Fase RED).
 *
 * Contrato de configuração (a implementar pelo Dev em vite.config / vitest.config):
 *   test: { environment: 'jsdom', setupFiles: ['./tests/setup.js'], globals: false }
 *
 * Este ficheiro instala:
 *   - matchers @testing-library/jest-dom;
 *   - um servidor de API simulado (globalThis.mockApi) que responde com os contratos
 *     da SPEC Parte I (§2) e regista cada pedido (método, caminho, query, headers, body);
 *   - mocks de Web Speech API (speechSynthesis + SpeechSynthesisUtterance);
 *   - mock de navigator.clipboard, window.print, navigator.share;
 *   - polyfills jsdom (matchMedia, ResizeObserver, IntersectionObserver, scrollTo,
 *     HTMLDialogElement.showModal/close, canvas.getContext).
 */
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

// ---------------------------------------------------------------------------
// Domínio oficial (SPEC §1)
// ---------------------------------------------------------------------------
export const PROVINCIAS = ['Huambo', 'Bié', 'Huíla'];

export const MUNICIPIOS = {
  Huambo: ['Huambo', 'Bailundo', 'Caála', 'Catchiungo', 'Chicala-Choloanga', 'Chinjenje', 'Ecunha', 'Londuimbali', 'Longonjo', 'Mungo', 'Ucuma'],
  'Bié': ['Kuito', 'Andulo', 'Camacupa', 'Catabola', 'Chinguar', 'Chitembo', 'Cuemba', 'Cunhinga', 'Nharea'],
  'Huíla': ['Lubango', 'Caconda', 'Cacula', 'Caluquembe', 'Chiange', 'Chibia', 'Chicomba', 'Chipindo', 'Humpata', 'Jamba', 'Kuvango', 'Matala', 'Quilengues'],
};

export const CULTURAS = ['Milho', 'Feijão', 'Soja', 'Mandioca', 'Arroz'];
const CULTURAS_EN = { Milho: 'Maize', 'Feijão': 'Beans', Soja: 'Soybean', Mandioca: 'Cassava', Arroz: 'Rice' };

export const RISCO_FALSA_PARTIDA = {
  Huambo: { probabilidade_pct: 0, ic90_pct: [0, 14], frequencia_historica: { ocorrencias: 0, total_epocas: 24, texto: '0 de 24 épocas' } },
  'Bié': { probabilidade_pct: 8, ic90_pct: [2, 26], frequencia_historica: { ocorrencias: 2, total_epocas: 24, texto: '2 de 24 épocas' } },
  'Huíla': { probabilidade_pct: 38, ic90_pct: [21, 57], frequencia_historica: { ocorrencias: 9, total_epocas: 24, texto: '9 de 24 épocas' } },
};

const NORM = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const canonicalProvince = (p) => PROVINCIAS.find((x) => NORM(x) === NORM(p)) ?? null;

// ---------------------------------------------------------------------------
// Respostas de referência (SPEC §2)
// ---------------------------------------------------------------------------
export const DEFAULT_METRICAS = { chuva_acumulada_recente_mm: 25.6, humidade_solo_raiz: 0.48, previsao_7dias_mm: 51.2 };

function evaluation(body = {}) {
  return {
    evaluation_id: crypto.randomUUID(),
    status: 'FAVORAVEL',
    score_confianca: 82,
    metricas: { ...DEFAULT_METRICAS },
    triggers_ativados: ['chuva_suficiente'],
    justificacoes_tecnicas: ['Chuva acumulada recente adequada para sementeira.'],
    is_fallback_weather: true,
    content_language: body.lang ?? 'pt',
  };
}

function advisory(body = {}) {
  const { evaluation_id, triggers_ativados, justificacoes_tecnicas, ...rest } = evaluation(body);
  return {
    ...rest,
    advisory_id: crypto.randomUUID(),
    recomendacao_extensao:
      body.lang === 'en'
        ? 'Soil moisture is adequate. Plant in the next days and monitor the rains.'
        : 'A humidade do solo é adequada. Semeie nos próximos dias e acompanhe as chuvas.',
    fonte_sintese: 'local',
  };
}

function audioSummary(body = {}) {
  return {
    resumo_audio:
      body.lang === 'en'
        ? 'Favourable conditions for maize in Caála. Soil moisture at 48 per cent. Confidence 82 out of 100.'
        : 'Condições favoráveis para milho na Caála. Humidade do solo em 48 por cento. Confiança de 82 em 100.',
    status: 'FAVORAVEL',
    score_confianca: 82,
    provincia: body.provincia ?? 'Huambo',
    municipio: body.municipio ?? 'Caála',
    cultura: body.cultura ?? 'Milho',
    data_consulta: body.data_consulta ?? '2026-11-15',
    content_language: body.lang ?? 'pt',
    fonte_sintese: 'local',
    cache_key: `${NORM(body.provincia ?? 'huambo')}|${NORM(body.municipio ?? 'caala')}|${NORM(body.cultura ?? 'milho')}|${body.data_consulta ?? '2026-11-15'}|${body.lang ?? 'pt'}`,
  };
}

function paginate(items, query) {
  const page = Number(query.get('page') ?? 1);
  const pageSize = Number(query.get('page_size') ?? 20);
  if (page < 1 || pageSize > 100 || pageSize < 1) return problem(422, 'Parâmetros de paginação inválidos.');
  const start = (page - 1) * pageSize;
  return json({
    items: items.slice(start, start + pageSize),
    page,
    page_size: pageSize,
    total: items.length,
    total_pages: Math.max(1, Math.ceil(items.length / pageSize)),
  });
}

function mapOverview(query) {
  const prov = canonicalProvince(query.get('provincia')) ?? 'Huambo';
  const lang = query.get('lang') ?? 'pt';
  return json({
    cultura: query.get('cultura') ?? 'Milho',
    data_consulta: query.get('data_consulta') ?? '2026-11-15',
    provincia_selecionada: prov,
    provincias: PROVINCIAS.map((p, i) => ({
      provincia: p,
      status: ['FAVORAVEL', 'AGUARDAR', 'DESFAVORAVEL'][i],
      score_confianca: [82, 61, 40][i],
      metricas: { ...DEFAULT_METRICAS },
    })),
    municipios: MUNICIPIOS[prov].map((m) => ({
      municipio: m,
      provincia: prov,
      status: 'FAVORAVEL',
      score_confianca: 80,
      metricas: { ...DEFAULT_METRICAS },
    })),
    is_fallback_weather: true,
    content_language: lang,
  });
}

function optimalPlanting(query) {
  const prov = canonicalProvince(query.get('provincia')) ?? 'Huambo';
  return json({
    provincia: prov,
    municipio: query.get('municipio') ?? MUNICIPIOS[prov][0],
    cultura: query.get('cultura') ?? 'Milho',
    janela_recomendada: { inicio: '2026-11-15', fim: '2026-12-13', semana_inicio: 46, semana_fim: 50 },
    ciclo_anual_52s: Array.from({ length: 52 }, (_, i) => ({
      semana: i + 1,
      status: i >= 45 && i <= 49 ? 'FAVORAVEL' : i >= 17 && i <= 34 ? 'DESFAVORAVEL' : 'AGUARDAR',
      indice_favorabilidade: i >= 45 && i <= 49 ? 80 : 30,
    })),
    ciclo_mensal_12m: Array.from({ length: 12 }, (_, i) => ({
      mes: i + 1,
      status: [10, 11, 0, 1].includes(i) ? 'FAVORAVEL' : [4, 5, 6, 7].includes(i) ? 'DESFAVORAVEL' : 'AGUARDAR',
      chuva_media_mm: [180, 160, 150, 90, 20, 2, 1, 3, 25, 90, 190, 200][i],
    })),
    risco_falsa_partida: { ...RISCO_FALSA_PARTIDA[prov] },
    avaliacao_atual: { status: 'FAVORAVEL', score_confianca: 82 },
    content_language: query.get('lang') ?? 'pt',
  });
}

// ---------------------------------------------------------------------------
// Helpers de resposta
// ---------------------------------------------------------------------------
export function json(body, { status = 200, headers = {} } = {}) {
  return { status, body, headers: { 'Content-Type': 'application/json', ...headers } };
}

export function problem(status, detail, { headers = {}, title, instance = '/api/v1/evaluate' } = {}) {
  const titles = { 400: 'Bad Request', 404: 'Not Found', 409: 'Conflict', 413: 'Payload Too Large', 422: 'Unprocessable Content', 429: 'Too Many Requests' };
  return {
    status,
    body: {
      type: `https://agrokairos.ao/errors/${status}`,
      title: title ?? titles[status] ?? 'Error',
      status,
      detail,
      instance,
      correlation_id: 'srv-corr-0001',
    },
    headers: { 'Content-Type': 'application/problem+json', ...headers },
  };
}

function defaultRoute(req) {
  const { path, query, body } = req;
  if (path.endsWith('/health')) {
    return json({ status: 'healthy', baseline_ready: true, provincias_ativas: PROVINCIAS, culturas_ativas: CULTURAS, data_servidor: '2026-11-15' });
  }
  if (path.endsWith('/api/v1/provinces')) return paginate(PROVINCIAS.map((p) => ({ nome: p })), query);
  if (path.endsWith('/api/v1/crops')) {
    const lang = query.get('lang') ?? 'pt';
    return paginate(CULTURAS.map((c) => ({ codigo: c, nome: lang === 'en' ? CULTURAS_EN[c] : c })), query);
  }
  if (path.endsWith('/api/v1/municipalities')) {
    const prov = canonicalProvince(query.get('provincia'));
    if (!prov) return problem(422, 'Província inválida.', { instance: '/api/v1/municipalities' });
    return paginate(MUNICIPIOS[prov].map((m) => ({ nome: m, provincia: prov })), query);
  }
  if (path.endsWith('/api/v1/evaluate')) return json(evaluation(body));
  if (path.endsWith('/api/v1/advisory')) return json(advisory(body));
  if (path.endsWith('/api/v1/audio-summary')) return json(audioSummary(body));
  if (path.endsWith('/api/v1/map-overview')) return mapOverview(query);
  if (path.endsWith('/api/v1/optimal-planting')) return optimalPlanting(query);
  return problem(404, `Rota desconhecida: ${path}`, { instance: path });
}

// ---------------------------------------------------------------------------
// Normalização de pedidos (aceita fetch(url, init) e fetch(Request))
// ---------------------------------------------------------------------------
function headersToObject(h) {
  const out = {};
  if (!h) return out;
  if (typeof Headers !== 'undefined' && h instanceof Headers) {
    h.forEach((v, k) => { out[k.toLowerCase()] = v; });
  } else if (Array.isArray(h)) {
    h.forEach(([k, v]) => { out[String(k).toLowerCase()] = String(v); });
  } else {
    Object.entries(h).forEach(([k, v]) => { out[k.toLowerCase()] = String(v); });
  }
  return out;
}

async function normalizeRequest(input, init = {}) {
  const isRequest = typeof Request !== 'undefined' && input instanceof Request;
  const rawUrl = isRequest ? input.url : String(input instanceof URL ? input.href : input);
  const url = new URL(rawUrl, 'http://localhost');
  const method = String(init.method ?? (isRequest ? input.method : 'GET')).toUpperCase();
  const headers = { ...(isRequest ? headersToObject(input.headers) : {}), ...headersToObject(init.headers) };
  let rawBody = init.body;
  if (rawBody === undefined && isRequest && method !== 'GET') {
    try { rawBody = await input.clone().text(); } catch { rawBody = undefined; }
  }
  let body = rawBody;
  if (typeof rawBody === 'string') {
    try { body = JSON.parse(rawBody); } catch { body = rawBody; }
  }
  return {
    url: url.href,
    path: url.pathname,
    query: url.searchParams,
    method,
    headers,
    body,
    signal: init.signal ?? (isRequest ? input.signal : undefined),
    correlationId: headers['x-correlation-id'],
  };
}

// ---------------------------------------------------------------------------
// Servidor simulado
// ---------------------------------------------------------------------------
const state = { calls: [], overrides: [], offline: false };

function matchOverride(req) {
  for (let i = state.overrides.length - 1; i >= 0; i -= 1) {
    const o = state.overrides[i];
    const methodOk = !o.method || o.method === req.method;
    const pathOk = typeof o.path === 'string' ? req.path.endsWith(o.path) : o.path.test(req.path);
    if (methodOk && pathOk) return o;
  }
  return null;
}

async function mockFetch(input, init) {
  const req = await normalizeRequest(input, init);
  state.calls.push(req);

  if (req.signal?.aborted) throw new DOMException('The operation was aborted.', 'AbortError');
  if (state.offline) throw new TypeError('Failed to fetch');

  const override = matchOverride(req);
  let result;
  if (override) {
    if (override.once) state.overrides.splice(state.overrides.indexOf(override), 1);
    result = await override.handler(req, () => defaultRoute(req));
  } else {
    result = defaultRoute(req);
  }
  if (result instanceof Error) throw result;

  if (req.signal?.aborted) throw new DOMException('The operation was aborted.', 'AbortError');

  const headers = new Headers(result.headers ?? {});
  if (!headers.has('X-Correlation-ID')) headers.set('X-Correlation-ID', req.correlationId ?? 'srv-generated-corr');
  return new Response(result.body === undefined ? null : JSON.stringify(result.body), {
    status: result.status ?? 200,
    headers,
  });
}

export const mockApi = {
  /** Todos os pedidos registados. */
  get calls() { return state.calls; },
  /** Pedidos cujo caminho termina em `path`. */
  callsTo(path, method) {
    return state.calls.filter((c) => c.path.endsWith(path) && (!method || c.method === method));
  },
  /** Substitui a resposta de uma rota. handler(req, fallback) → {status, body, headers} | Promise | Error. */
  on(path, handler, { method, once = false } = {}) {
    state.overrides.push({ path, handler, method, once });
  },
  /** Simula falha total de rede (fetch rejeita com TypeError). */
  setOffline(value) { state.offline = Boolean(value); },
  reset() {
    state.calls.length = 0;
    state.overrides.length = 0;
    state.offline = false;
  },
  json,
  problem,
};

globalThis.mockApi = mockApi;

// ---------------------------------------------------------------------------
// Web Speech API
// ---------------------------------------------------------------------------
export class MockSpeechSynthesisUtterance {
  constructor(text = '') {
    this.text = text;
    this.lang = '';
    this.rate = 1;
    this.pitch = 1;
    this.volume = 1;
    this.voice = null;
    this.onstart = null;
    this.onend = null;
    this.onerror = null;
    this._listeners = {};
  }

  addEventListener(type, cb) { (this._listeners[type] ??= []).push(cb); }

  removeEventListener(type, cb) { this._listeners[type] = (this._listeners[type] ?? []).filter((f) => f !== cb); }

  _emit(type) {
    const ev = { type, utterance: this };
    this[`on${type}`]?.(ev);
    (this._listeners[type] ?? []).forEach((cb) => cb(ev));
  }
}

function createSpeechSynthesisMock() {
  const synth = {
    speaking: false,
    pending: false,
    paused: false,
    onvoiceschanged: null,
    current: null,
    speak: vi.fn((utterance) => {
      synth.current = utterance;
      synth.speaking = true;
      utterance?._emit?.('start');
    }),
    cancel: vi.fn(() => {
      const u = synth.current;
      synth.speaking = false;
      synth.current = null;
      u?._emit?.('end');
    }),
    pause: vi.fn(() => { synth.paused = true; }),
    resume: vi.fn(() => { synth.paused = false; }),
    getVoices: vi.fn(() => [
      { name: 'Português', lang: 'pt-PT', default: true, localService: true, voiceURI: 'pt-PT' },
      { name: 'English', lang: 'en-US', default: false, localService: true, voiceURI: 'en-US' },
    ]),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    /** Termina a locução corrente (simula fim natural). */
    finish() {
      const u = synth.current;
      synth.speaking = false;
      synth.current = null;
      u?._emit?.('end');
    },
  };
  return synth;
}

export function installSpeech() {
  const synth = createSpeechSynthesisMock();
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true, writable: true });
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: MockSpeechSynthesisUtterance, configurable: true, writable: true });
  globalThis.SpeechSynthesisUtterance = MockSpeechSynthesisUtterance;
  return synth;
}

/** Remove a Web Speech API (browser sem suporte de voz). */
export function disableSpeech() {
  delete window.speechSynthesis;
  delete window.SpeechSynthesisUtterance;
  delete globalThis.SpeechSynthesisUtterance;
}

globalThis.installSpeech = installSpeech;
globalThis.disableSpeech = disableSpeech;

// ---------------------------------------------------------------------------
// Clipboard / print / share
// ---------------------------------------------------------------------------
export function installClipboard() {
  const clipboard = {
    writeText: vi.fn(() => Promise.resolve()),
    readText: vi.fn(() => Promise.resolve('')),
  };
  Object.defineProperty(navigator, 'clipboard', { value: clipboard, configurable: true, writable: true });
  return clipboard;
}

// ---------------------------------------------------------------------------
// Polyfills jsdom
// ---------------------------------------------------------------------------
function installPolyfills() {
  window.matchMedia = vi.fn((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
  window.scrollTo = vi.fn();
  window.print = vi.fn();
  Object.defineProperty(navigator, 'share', { value: undefined, configurable: true, writable: true });

  globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  globalThis.IntersectionObserver = class {
    constructor() { this.root = null; this.rootMargin = ''; this.thresholds = []; }
    observe() {} unobserve() {} disconnect() {} takeRecords() { return []; }
  };

  if (typeof HTMLDialogElement !== 'undefined') {
    if (!HTMLDialogElement.prototype.showModal) {
      HTMLDialogElement.prototype.showModal = function showModal() { this.setAttribute('open', ''); };
    }
    if (!HTMLDialogElement.prototype.show) {
      HTMLDialogElement.prototype.show = function show() { this.setAttribute('open', ''); };
    }
    if (!HTMLDialogElement.prototype.close) {
      HTMLDialogElement.prototype.close = function close() {
        this.removeAttribute('open');
        this.dispatchEvent(new Event('close'));
      };
    }
  }

  HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
    drawImage: vi.fn(),
    getImageData: vi.fn(() => ({ data: new Uint8ClampedArray([0, 0, 0, 0]) })),
    putImageData: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    setTransform: vi.fn(),
    measureText: vi.fn(() => ({ width: 0 })),
  }));
  if (!HTMLElement.prototype.scrollIntoView) HTMLElement.prototype.scrollIntoView = vi.fn();
}

// ---------------------------------------------------------------------------
// Ciclo de vida
// ---------------------------------------------------------------------------
beforeEach(() => {
  mockApi.reset();
  globalThis.fetch = vi.fn(mockFetch);
  window.fetch = globalThis.fetch;
  installPolyfills();
  installSpeech();
  installClipboard();
  window.localStorage.clear();
  window.sessionStorage.clear();
  delete window.__xss;
});

afterEach(() => {
  cleanup();
  window.history.replaceState({}, '', '/');
  vi.useRealTimers();
});
