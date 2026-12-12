import { API_BASE_URL, CATALOG_CACHE_TTL_MS, REQUEST_TIMEOUT_MS } from '../config/env.js';
import { fallbackCrops, fallbackMunicipalities, fallbackProvinces } from '../config/catalogFallback.js';

export class ApiProblemError extends Error {
  constructor({ status = 0, title = '', detail = '', type = 'about:blank', instance = '', correlationId = '', retryAfter = null, kind = 'http' }) {
    super(detail || title || `HTTP ${status}`);
    this.name = 'ApiProblemError';
    this.status = status;
    this.title = title;
    this.detail = detail;
    this.type = type;
    this.instance = instance;
    this.correlationId = correlationId;
    this.retryAfter = retryAfter;
    this.kind = kind;
  }

  get isNetwork() {
    return this.kind === 'network';
  }

  get isTimeout() {
    return this.kind === 'timeout';
  }

  get isRateLimited() {
    return this.status === 429;
  }

  get isValidation() {
    return this.status === 422;
  }
}

export function createCorrelationId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  const rand = () => Math.random().toString(16).slice(2, 10);
  return `ak-${Date.now().toString(16)}-${rand()}-${rand()}`;
}

export function parseRetryAfter(value) {
  if (value == null || value === '') return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, Math.ceil(seconds));
  const date = Date.parse(value);
  if (Number.isNaN(date)) return null;
  return Math.max(0, Math.ceil((date - Date.now()) / 1000));
}

function buildUrl(path, query) {
  const url = new URL(`${API_BASE_URL}${path}`);
  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
    });
  }
  return url.toString();
}

async function readBody(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { detail: text };
  }
}

function linkSignals(external, controller) {
  if (!external) return () => {};
  if (external.aborted) {
    controller.abort(external.reason);
    return () => {};
  }
  const onAbort = () => controller.abort(external.reason);
  external.addEventListener('abort', onAbort, { once: true });
  return () => external.removeEventListener('abort', onAbort);
}

export async function request(path, { method = 'GET', query, body, signal, timeoutMs = REQUEST_TIMEOUT_MS } = {}) {
  const correlationId = createCorrelationId();
  const controller = new AbortController();
  const unlink = linkSignals(signal, controller);
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const headers = { Accept: 'application/json, application/problem+json', 'X-Correlation-ID': correlationId };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (error) {
    if (signal?.aborted && !timedOut) throw error;
    throw new ApiProblemError({
      kind: timedOut ? 'timeout' : 'network',
      title: timedOut ? 'timeout' : 'network',
      detail: '',
      instance: path,
      correlationId,
    });
  } finally {
    clearTimeout(timer);
    unlink();
  }

  const payload = await readBody(response);
  if (!response.ok) {
    const problem = payload && typeof payload === 'object' ? payload : {};
    throw new ApiProblemError({
      status: response.status,
      title: typeof problem.title === 'string' ? problem.title : '',
      detail: typeof problem.detail === 'string' ? problem.detail : '',
      type: typeof problem.type === 'string' ? problem.type : 'about:blank',
      instance: typeof problem.instance === 'string' ? problem.instance : path,
      correlationId: problem.correlation_id || response.headers.get('X-Correlation-ID') || correlationId,
      retryAfter: parseRetryAfter(response.headers.get('Retry-After')),
      kind: 'http',
    });
  }
  return payload;
}

const catalogCache = new Map();

async function cachedCatalog(key, loader, fallback) {
  const now = Date.now();
  const hit = catalogCache.get(key);
  if (hit && (hit.promise || hit.expires > now)) return hit.promise ?? hit.value;

  const promise = loader()
    .then((data) => {
      const value = { items: Array.isArray(data?.items) ? data.items : [], fromFallback: false };
      catalogCache.set(key, { value, expires: Date.now() + CATALOG_CACHE_TTL_MS });
      return value;
    })
    .catch((error) => {
      catalogCache.delete(key);
      if (error instanceof ApiProblemError && (error.isNetwork || error.isTimeout || error.status >= 500)) {
        return { items: fallback(), fromFallback: true, error };
      }
      throw error;
    });

  catalogCache.set(key, { promise, expires: 0 });
  return promise;
}

export function clearCatalogCache() {
  catalogCache.clear();
}

export function getProvinces() {
  return cachedCatalog('provinces', () => request('/api/v1/provinces', { query: { page: 1, page_size: 20 } }), fallbackProvinces);
}

export function getCrops(lang = 'pt') {
  return cachedCatalog(`crops:${lang}`, () => request('/api/v1/crops', { query: { lang, page: 1, page_size: 20 } }), () => fallbackCrops(lang));
}

export function getMunicipalities(provincia) {
  return cachedCatalog(
    `municipalities:${provincia}`,
    () => request('/api/v1/municipalities', { query: { provincia, page: 1, page_size: 100 } }),
    () => fallbackMunicipalities(provincia),
  );
}

function consultationBody({ provincia, municipio, cultura, data_consulta, lang }) {
  return { provincia, municipio, cultura, data_consulta, lang };
}

export function evaluate(params, { signal } = {}) {
  return request('/api/v1/evaluate', { method: 'POST', body: consultationBody(params), signal });
}

export function advisory(params, { signal } = {}) {
  return request('/api/v1/advisory', { method: 'POST', body: consultationBody(params), signal });
}

export async function evaluateAndAdvise(params, { signal } = {}) {
  const [evaluation, advice] = await Promise.all([evaluate(params, { signal }), advisory(params, { signal })]);
  return { evaluation, advisory: advice };
}

export function audioSummary(params, { signal } = {}) {
  return request('/api/v1/audio-summary', { method: 'POST', body: consultationBody(params), signal });
}

export function mapOverview({ cultura, data_consulta, provincia, lang }, { signal } = {}) {
  return request('/api/v1/map-overview', { query: { cultura, data_consulta, provincia, lang }, signal });
}

export function optimalPlanting({ provincia, cultura, municipio, data_consulta, lang }, { signal } = {}) {
  return request('/api/v1/optimal-planting', { query: { provincia, cultura, municipio, data_consulta, lang }, signal });
}

export function health({ signal } = {}) {
  return request('/health', { signal });
}

export function isAbortError(error) {
  return error?.name === 'AbortError';
}
