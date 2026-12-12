import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildAudioSummaryKey,
  clearAudioSummaryCache,
  fetchAudioSummary,
} from './audioSummary.js';

afterEach(() => {
  clearAudioSummaryCache();
  vi.unstubAllGlobals();
});

describe('audioSummary service — cache partilhada entre Mapa, Ciclo e Consulta', () => {
  it('gera a mesma chave canónica independente de maiúsculas e acentos', () => {
    const k1 = buildAudioSummaryKey({
      provincia: 'Huambo',
      municipio: 'Caála',
      cultura: 'Milho',
      data_consulta: '2026-11-19',
      language: 'pt',
    });
    const k2 = buildAudioSummaryKey({
      provincia: ' huambo ',
      municipio: 'caala',
      cultura: 'milho',
      data_consulta: '2026-11-19',
      language: 'pt',
    });
    expect(k1).toBe(k2);
  });

  it('reutiliza exatamente o mesmo resumo para Mapa, Ciclo e Consulta com as mesmas variáveis', async () => {
    const payload = {
      resumo_audio: 'Resumo falado para Milho em Caála, Huambo. Recomenda-se aguardar.',
      status: 'AGUARDAR',
      score_confianca: 75,
      content_language: 'pt',
    };
    const fetchSpy = vi.fn(async () => ({
      ok: true,
      status: 200,
      text: async () => JSON.stringify(payload),
    }));
    vi.stubGlobal('fetch', fetchSpy);

    const first = await fetchAudioSummary({
      provincia: 'Huambo',
      municipio: 'Caála',
      cultura: 'Milho',
      data_consulta: '2026-11-19',
      language: 'pt',
    });
    const second = await fetchAudioSummary({
      provincia: 'Huambo',
      municipio: 'Caála',
      cultura: 'Milho',
      data_consulta: '2026-11-19',
      language: 'pt',
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(second.resumo_audio).toBe(first.resumo_audio);

    // Changing municipality triggers a new request
    await fetchAudioSummary({
      provincia: 'Huambo',
      municipio: 'Bailundo',
      cultura: 'Milho',
      data_consulta: '2026-11-19',
      language: 'pt',
    });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
