import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearAudioSummaryCache } from '../../services/audioSummary.js';
import { fireEvent, render, screen, waitFor } from '../../test/render.jsx';
import AudioSummaryButton from './AudioSummaryButton.jsx';

afterEach(() => {
  clearAudioSummaryCache();
  vi.unstubAllGlobals();
});

describe('AudioSummaryButton', () => {
  it('obtém o resumo gerado pelo backend (Gemini) e lê em voz alta partilhando cache', async () => {
    const spokenText =
      'Resumo em áudio para Milho em Caála, Huambo. Recomenda-se aguardar com confiança de setenta e cinco em cem.';
    const fetchSpy = vi.fn(async () => ({
      ok: true,
      status: 200,
      text: async () =>
        JSON.stringify({
          resumo_audio: spokenText,
          status: 'AGUARDAR',
          score_confianca: 75,
          content_language: 'pt',
        }),
    }));
    const speak = vi.fn();
    const cancel = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    vi.stubGlobal('speechSynthesis', { speak, cancel });
    vi.stubGlobal(
      'SpeechSynthesisUtterance',
      function MockUtterance(text) {
        this.text = text;
      },
    );

    const { rerender } = render(
      <AudioSummaryButton
        provincia="Huambo"
        municipio="Caála"
        cultura="Milho"
        data_consulta="2026-11-19"
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Ouvir resumo em áudio' }));

    await waitFor(() => {
      expect(speak).toHaveBeenCalledTimes(1);
    });
    expect(speak.mock.calls[0][0].text).toBe(spokenText);
    expect(screen.getByRole('button', { name: 'Parar áudio' })).toBeInTheDocument();

    // Stop playback
    fireEvent.click(screen.getByRole('button', { name: 'Parar áudio' }));
    expect(cancel).toHaveBeenCalled();

    // Another view (e.g. Ciclo or Consulta) with identical variables uses cached summary
    rerender(
      <AudioSummaryButton
        provincia="Huambo"
        municipio="Caála"
        cultura="Milho"
        data_consulta="2026-11-19"
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Ouvir resumo em áudio' }));
    await waitFor(() => {
      expect(speak).toHaveBeenCalledTimes(2);
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(speak.mock.calls[1][0].text).toBe(spokenText);
  });
});
