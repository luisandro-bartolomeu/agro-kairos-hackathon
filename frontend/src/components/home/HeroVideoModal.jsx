import { useEffect } from 'react';
import { useI18n } from '../../i18n/useI18n.js';

const DEMO_VIDEO_EMBED_URL = 'https://www.youtube.com/embed/ZNj6ia1qK0s?autoplay=1&rel=0';
const DEMO_VIDEO_WATCH_URL = 'https://youtu.be/ZNj6ia1qK0s';

export default function HeroVideoModal({ isOpen, onClose }) {
  const { t } = useI18n();

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hero-video-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/85 p-2.5 backdrop-blur-sm sm:p-4"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-line bg-surface shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <h2 id="hero-video-modal-title" className="text-sm font-semibold text-ink sm:text-base">
            {t('home.hero.videoModalTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('home.hero.videoModalClose')}
            className="inline-flex min-h-9 min-w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line bg-canvas px-3 py-1 text-xs font-semibold text-ink-muted transition-colors hover:border-line-strong hover:text-ink"
          >
            ✕
          </button>
        </div>

        <div className="aspect-video w-full bg-black">
          <iframe
            src={DEMO_VIDEO_EMBED_URL}
            title={t('home.hero.videoModalTitle')}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="h-full w-full border-0"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-xs">
          <a
            href={DEMO_VIDEO_WATCH_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-aurora-cyan underline underline-offset-4 hover:text-ink"
          >
            {t('home.hero.videoOpenExternal')} ↗
          </a>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer font-semibold text-ink-muted hover:text-ink"
          >
            {t('home.hero.videoModalClose')}
          </button>
        </div>
      </div>
    </div>
  );
}
