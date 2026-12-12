import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n/useI18n.js';
import { buildAudioSummaryKey, fetchAudioSummary } from '../../services/audioSummary.js';
import { SpeakerIcon } from './icons.jsx';

function isSpeechSupported() {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

/**
 * Button that retrieves the shared Gemini audio briefing (cached across Map, Cycle, and
 * Consultation for identical variables) and speaks it aloud via browser voice synthesis.
 */
export default function AudioSummaryButton({
  provincia,
  municipio = '',
  cultura = 'Milho',
  data_consulta,
  fallbackText = '',
  className = '',
}) {
  const { t, language } = useI18n();
  const [status, setStatus] = useState('idle'); // 'idle' | 'loading' | 'speaking' | 'error'
  const [spokenText, setSpokenText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const activeKeyRef = useRef('');

  const currentKey = buildAudioSummaryKey({
    provincia,
    municipio,
    cultura,
    data_consulta,
    language,
  });

  useEffect(() => {
    activeKeyRef.current = currentKey;
    return () => {
      if (isSpeechSupported()) {
        window.speechSynthesis.cancel();
      }
    };
  }, [currentKey]);

  const speakText = (textToSpeak) => {
    if (!isSpeechSupported()) {
      setSpokenText(textToSpeak);
      setErrorMsg(t('audioSummary.unsupportedSpeech'));
      setStatus('error');
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = language === 'pt' ? 'pt-PT' : 'en-US';
    utterance.rate = 0.96;
    utterance.onend = () => setStatus('idle');
    utterance.onerror = () => setStatus('idle');

    setSpokenText(textToSpeak);
    setErrorMsg('');
    setStatus('speaking');
    window.speechSynthesis.speak(utterance);
  };

  const handleClick = async () => {
    if (!provincia || !cultura || !data_consulta) return;

    if (status === 'speaking') {
      if (isSpeechSupported()) {
        window.speechSynthesis.cancel();
      }
      setStatus('idle');
      return;
    }

    if (status === 'loading') return;

    setStatus('loading');
    setErrorMsg('');
    const requestKey = currentKey;

    try {
      const response = await fetchAudioSummary({
        provincia,
        municipio,
        cultura,
        data_consulta,
        language,
      });
      if (activeKeyRef.current !== requestKey) return;
      speakText(response.resumo_audio);
    } catch {
      if (activeKeyRef.current !== requestKey) return;
      if (fallbackText && fallbackText.trim()) {
        speakText(fallbackText.trim());
      } else {
        setErrorMsg(t('audioSummary.error'));
        setStatus('error');
      }
    }
  };

  const label =
    status === 'loading'
      ? t('audioSummary.loading')
      : status === 'speaking'
        ? t('audioSummary.stop')
        : t('audioSummary.listen');

  return (
    <div className={`space-y-2 ${className}`}>
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={status === 'speaking'}
        aria-busy={status === 'loading'}
        disabled={status === 'loading' || !provincia}
        className={`inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border px-4 py-2 font-display text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-wait disabled:opacity-70 sm:w-auto ${
          status === 'speaking'
            ? 'border-transparent bg-action text-action-ink'
            : 'border-line-strong bg-canvas text-ink hover:border-aurora-text hover:text-interactive'
        }`}
      >
        <SpeakerIcon className="size-4 shrink-0 text-label" />
        <span>{label}</span>
      </button>

      {errorMsg ? (
        <p role="status" className="text-xs text-ink-muted">
          {errorMsg}
        </p>
      ) : null}

      {spokenText ? (
        <details className="rounded-lg border border-line bg-canvas/70 px-3 py-2 text-xs text-ink-muted">
          <summary className="cursor-pointer font-medium text-ink-subtle hover:text-ink">
            {t('audioSummary.transcriptToggle')}
          </summary>
          <p className="mt-2 leading-relaxed text-ink">{spokenText}</p>
        </details>
      ) : null}
    </div>
  );
}
