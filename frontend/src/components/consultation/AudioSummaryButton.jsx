import { useCallback, useEffect, useRef, useState } from 'react';
import { ProblemAlert, useI18n } from '../../i18n/I18nContext.jsx';
import { audioSummary, isAbortError } from '../../services/api.js';
import { stripMarkdown } from '../../utils/formatters.js';

function speechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
}

function pickVoice(lang) {
  const voices = window.speechSynthesis.getVoices?.() ?? [];
  const prefix = lang.slice(0, 2).toLowerCase();
  return voices.find((v) => v.lang?.toLowerCase() === lang.toLowerCase()) ?? voices.find((v) => v.lang?.toLowerCase().startsWith(prefix)) ?? null;
}

export default function AudioSummaryButton({ request }) {
  const { t, speechLang } = useI18n();
  const [phase, setPhase] = useState('idle');
  const [transcript, setTranscript] = useState('');
  const [unsupported, setUnsupported] = useState(false);
  const [error, setError] = useState(null);
  const controllerRef = useRef(null);
  const requestKey = JSON.stringify(request);

  const stop = useCallback(() => {
    if (speechSupported()) window.speechSynthesis.cancel();
    setPhase('idle');
  }, []);

  useEffect(
    () => () => {
      controllerRef.current?.abort();
      if (speechSupported()) window.speechSynthesis.cancel();
    },
    [],
  );

  useEffect(() => {
    controllerRef.current?.abort();
    if (speechSupported()) window.speechSynthesis.cancel();
    setPhase('idle');
    setTranscript('');
    setError(null);
    setUnsupported(false);
  }, [requestKey]);

  const speak = (text) => {
    if (!speechSupported()) {
      setUnsupported(true);
      setPhase('idle');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new window.SpeechSynthesisUtterance(text);
      utterance.lang = speechLang;
      const voice = pickVoice(speechLang);
      if (voice) utterance.voice = voice;
      utterance.rate = 0.95;
      utterance.onend = () => setPhase('idle');
      utterance.onerror = () => setPhase('idle');
      setPhase('speaking');
      window.speechSynthesis.speak(utterance);
    } catch {
      setUnsupported(true);
      setPhase('idle');
    }
  };

  const play = async () => {
    setError(null);
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setPhase('loading');
    try {
      const data = await audioSummary(request, { signal: controller.signal });
      if (controller.signal.aborted) return;
      const text = stripMarkdown(data?.resumo_audio);
      setTranscript(text);
      if (text) speak(text);
      else setPhase('idle');
    } catch (err) {
      if (isAbortError(err) || controller.signal.aborted) return;
      setError(err);
      setPhase('idle');
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="ak-btn ak-btn-secondary" onClick={play} disabled={phase === 'loading'} aria-busy={phase === 'loading'}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
            <path fill="currentColor" d="M3 10v4h4l5 4V6L7 10H3Zm13.5 2A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4ZM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6Z" />
          </svg>
          {phase === 'loading' ? t('audio.loading') : t('audio.listen')}
        </button>
        {phase === 'speaking' ? (
          <button type="button" className="ak-btn ak-btn-ghost border border-[var(--color-panel-border)]" onClick={stop}>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
              <rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" />
            </svg>
            {t('audio.stop')}
          </button>
        ) : null}
      </div>

      {error ? <ProblemAlert error={error} onRetry={play} /> : null}

      {unsupported ? (
        <p role="status" className="ak-alert ak-alert-warning text-sm">
          {t('audio.unsupported')}
        </p>
      ) : null}

      {transcript ? (
        <figure className="m-0 rounded-xl border border-[var(--color-panel-border)] p-3">
          <figcaption className="ak-muted text-xs">{t('audio.transcript')}</figcaption>
          <p className="mt-1 whitespace-pre-line break-words">{transcript}</p>
        </figure>
      ) : null}
    </div>
  );
}
