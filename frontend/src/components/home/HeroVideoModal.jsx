import { useEffect, useId, useRef } from 'react';
import { useI18n } from '../../i18n/I18nContext.jsx';
import { DEMO_VIDEO_EMBED_URL } from '../../config/env.js';

export default function HeroVideoModal({ onClose }) {
  const { t } = useI18n();
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open && typeof dialog.showModal === 'function') {
      try {
        dialog.showModal();
      } catch {
        dialog.setAttribute('open', '');
      }
    }
    closeRef.current?.focus();
    return () => {
      if (dialog?.open && typeof dialog.close === 'function') dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="ak-dialog m-auto"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          onClose();
        }
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="flex items-center justify-between gap-3 border-b border-[var(--color-panel-border)] px-4 py-3">
        <h2 id={titleId} className="text-base font-semibold">
          {t('home.demoTitle')}
        </h2>
        <button ref={closeRef} type="button" className="ak-btn ak-btn-ghost min-h-10 px-3" onClick={onClose}>
          {t('common.close')}
        </button>
      </div>
      <div className="aspect-video w-full bg-black">
        <iframe
          className="h-full w-full"
          src={DEMO_VIDEO_EMBED_URL}
          title={t('home.demoTitle')}
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          loading="lazy"
        />
      </div>
    </dialog>
  );
}
