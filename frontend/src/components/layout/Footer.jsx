import { useI18n } from '../../i18n/I18nContext.jsx';
import { DEMO_VIDEO_URL } from '../../config/env.js';

export default function Footer() {
  const { t } = useI18n();
  return (
    <footer className="mt-16 border-t border-[var(--color-panel-border)] bg-[var(--color-space-black)]">
      <div className="ak-container flex flex-col gap-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <img src="/favicon.svg" alt="" width="28" height="28" className="h-7 w-7" />
          <div>
            <p className="font-semibold">{t('footer.rights')}</p>
            <p className="ak-muted">{t('footer.tagline')}</p>
          </div>
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-2">
          <li>
            <a href="/mapa">{t('nav.map')}</a>
          </li>
          <li>
            <a href="/ciclo">{t('nav.cycle')}</a>
          </li>
          <li>
            <a href="/consulta">{t('nav.consult')}</a>
          </li>
          <li>
            <a href={DEMO_VIDEO_URL} target="_blank" rel="noopener noreferrer">
              YouTube ↗
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
