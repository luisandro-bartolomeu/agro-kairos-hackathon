import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { useI18n } from '../../i18n/useI18n.js';
import { SpeakerIcon } from '../ui/icons.jsx';
import { markTourSeen, TOUR_STEPS_BY_MODE } from './tourSteps.js';

function isSpeechSupported() {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

/**
 * Spotlight Guided Tour (Coach Marks) for first-time visitors across Map, Cycle, and
 * Traditional Consultation. Highlights each interactive control without blocking page focus.
 */
export default function GuidedTour({ mode, isOpen, onClose }) {
  const { t, language } = useI18n();
  const steps = TOUR_STEPS_BY_MODE[mode] ?? TOUR_STEPS_BY_MODE.map;
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const safeIndex = clamp(stepIndex, 0, Math.max(steps.length - 1, 0));
  const currentStep = steps[safeIndex];

  const handleClose = useCallback(() => {
    if (isSpeechSupported()) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setStepIndex(0);
    markTourSeen();
    onClose?.();
  }, [onClose]);

  // Measure target element rect & scroll smoothly into view when step changes
  useLayoutEffect(() => {
    if (!isOpen || !currentStep) return undefined;

    const updateRect = () => {
      const el = document.querySelector(currentStep.selector);
      if (!el) {
        setTargetRect(null);
        return;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        setTargetRect(null);
        return;
      }
      setTargetRect({
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
        bottom: rect.bottom,
      });
    };

    const targetEl = document.querySelector(currentStep.selector);
    if (targetEl && typeof targetEl.scrollIntoView === 'function') {
      try {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } catch {
        // Ignore in environments without smooth scroll support
      }
    }

    updateRect();
    window.addEventListener('resize', updateRect);
    window.addEventListener('scroll', updateRect, true);
    return () => {
      window.removeEventListener('resize', updateRect);
      window.removeEventListener('scroll', updateRect, true);
    };
  }, [isOpen, currentStep]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleClose]);

  // Stop speech when closed or unmounted
  useEffect(() => {
    return () => {
      if (isSpeechSupported()) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isOpen, safeIndex]);

  if (!isOpen || !currentStep) return null;

  const isFirst = safeIndex === 0;
  const isLast = safeIndex === steps.length - 1;
  const title = t(currentStep.titleKey);
  const body = t(currentStep.bodyKey);

  const handleToggleSpeak = () => {
    if (!isSpeechSupported()) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(`${title}. ${body}`);
    utterance.lang = language === 'pt' ? 'pt-PT' : 'en-US';
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  // Compute safe viewport position for the guide card (mobile-first: dock cleanly without clipping)
  const viewportW = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const viewportH = typeof window !== 'undefined' ? window.innerHeight : 768;
  const isMobileViewport = viewportW < 640;
  const cardWidth = Math.min(360, viewportW - 24);

  let cardStyle;
  if (isMobileViewport) {
    // On mobile screens, dock at bottom (or top if target sits in the lower half) so buttons never clip off-screen
    const targetInLowerHalf = targetRect && targetRect.top > viewportH * 0.52;
    cardStyle = targetInLowerHalf
      ? { top: '12px', left: '12px', right: '12px', maxHeight: `${viewportH - 24}px`, overflowY: 'auto' }
      : { bottom: '12px', left: '12px', right: '12px', maxHeight: `${viewportH - 24}px`, overflowY: 'auto' };
  } else if (targetRect) {
    const spaceBelow = viewportH - targetRect.bottom;
    const placeAbove = spaceBelow < 250 && targetRect.top > 250;
    const top = placeAbove
      ? clamp(targetRect.top - 240, 12, Math.max(12, viewportH - 250))
      : clamp(targetRect.bottom + 14, 12, Math.max(12, viewportH - 250));
    const left = clamp(targetRect.left, 12, Math.max(12, viewportW - cardWidth - 12));
    cardStyle = { top: `${top}px`, left: `${left}px`, width: `${cardWidth}px` };
  } else {
    cardStyle = { bottom: '20px', right: '20px', width: `${cardWidth}px` };
  }

  const spotlightLeft = targetRect ? Math.max(4, targetRect.left - 6) : 0;
  const spotlightTop = targetRect ? Math.max(4, targetRect.top - 6) : 0;
  const spotlightWidth = targetRect
    ? Math.min(targetRect.width + 12, Math.max(0, viewportW - spotlightLeft - 4))
    : 0;
  const spotlightHeight = targetRect
    ? Math.min(targetRect.height + 12, Math.max(0, viewportH - spotlightTop - 4))
    : 0;

  return (
    <div className="pointer-events-none fixed inset-0 z-50" aria-live="polite">
      {/* Spotlight cutout ring around target element */}
      {targetRect ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-2xl border-2 border-aurora-cyan transition-all duration-200"
          style={{
            top: `${spotlightTop}px`,
            left: `${spotlightLeft}px`,
            width: `${spotlightWidth}px`,
            height: `${spotlightHeight}px`,
            boxShadow: '0 0 0 9999px rgba(8, 15, 30, 0.72)',
          }}
        />
      ) : null}

      {/* Floating Tour Popover Card */}
      <aside
        role="region"
        aria-label={t('tour.dialogLabel')}
        style={cardStyle}
        className="pointer-events-auto fixed rounded-2xl border border-aurora-text/70 bg-surface p-4 shadow-2xl sm:p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-medium tracking-wider text-label uppercase">
            {t('tour.stepCounter', { current: safeIndex + 1, total: steps.length })}
          </span>

          <div className="flex items-center gap-2">
            {isSpeechSupported() ? (
              <button
                type="button"
                onClick={handleToggleSpeak}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-line-strong bg-canvas px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-aurora-text focus-visible:outline-2 focus-visible:outline-focus"
              >
                <SpeakerIcon className="size-3 text-label" />
                <span>{isSpeaking ? t('tour.stopSpeakStep') : t('tour.speakStep')}</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleClose}
              className="cursor-pointer rounded-md px-2 py-1 text-xs font-medium text-ink-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
            >
              {t('tour.skip')}
            </button>
          </div>
        </div>

        <h3 className="mt-2 font-display text-base font-semibold text-ink">{title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{body}</p>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
          <button
            type="button"
            disabled={isFirst}
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            className="cursor-pointer rounded-lg border border-line-strong bg-canvas px-3 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:border-aurora-text hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-focus"
          >
            {t('tour.prev')}
          </button>

          <button
            type="button"
            onClick={() => {
              if (isLast) {
                handleClose();
              } else {
                setStepIndex((i) => Math.min(steps.length - 1, i + 1));
              }
            }}
            className="cursor-pointer rounded-lg bg-action px-4 py-1.5 text-xs font-semibold text-action-ink transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            {isLast ? t('tour.finish') : t('tour.next')}
          </button>
        </div>
      </aside>
    </div>
  );
}
