import { API_PATHS } from '../config/api.js';
import { LANGUAGES } from '../i18n/config.js';
import { isPlainObject } from '../utils/validators.js';
import { ApiError, requestJson } from './api.js';

const audioCache = new Map();
const inflightRequests = new Map();

function normalizePart(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

/**
 * Builds the canonical cache key so Map, Cycle, and Traditional Consultation always
 * share the exact same audio summary whenever the input variables match.
 */
export function buildAudioSummaryKey({
  provincia,
  municipio = '',
  cultura = 'Milho',
  data_consulta = '',
  language = LANGUAGES.pt,
}) {
  const normLang = language === LANGUAGES.en ? LANGUAGES.en : LANGUAGES.pt;
  return [
    normalizePart(provincia),
    normalizePart(municipio),
    normalizePart(cultura),
    String(data_consulta ?? '').trim(),
    normLang,
  ].join('|');
}

export function clearAudioSummaryCache() {
  audioCache.clear();
  inflightRequests.clear();
}

/**
 * Fetches (or returns from cache) the Gemini-synthesized spoken audio summary for a
 * given province, optional municipality, crop, date, and interface language.
 */
export async function fetchAudioSummary({
  provincia,
  municipio = '',
  cultura = 'Milho',
  data_consulta,
  language = LANGUAGES.pt,
  signal,
}) {
  const key = buildAudioSummaryKey({ provincia, municipio, cultura, data_consulta, language });

  if (audioCache.has(key)) {
    return audioCache.get(key);
  }

  if (inflightRequests.has(key)) {
    return inflightRequests.get(key);
  }

  const body = {
    provincia,
    cultura,
    data_consulta,
    lang: language === LANGUAGES.en ? LANGUAGES.en : LANGUAGES.pt,
  };
  if (municipio && String(municipio).trim()) {
    body.municipio = String(municipio).trim();
  }

  const promise = requestJson(API_PATHS.audioSummary, {
    method: 'POST',
    body,
    signal,
  })
    .then((data) => {
      if (!isPlainObject(data) || typeof data.resumo_audio !== 'string' || !data.resumo_audio.trim()) {
        throw new ApiError('malformed', 'Resumo de áudio inválido', { path: API_PATHS.audioSummary });
      }
      audioCache.set(key, data);
      return data;
    })
    .finally(() => {
      inflightRequests.delete(key);
    });

  inflightRequests.set(key, promise);
  return promise;
}
