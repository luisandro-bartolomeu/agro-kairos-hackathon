import { useState } from 'react';
import { useI18n } from '../../i18n/useI18n.js';
import { WORKSPACE_TABS } from '../../routing/routes.js';
import GuidedTour from '../tour/GuidedTour.jsx';
import { hasSeenTour } from '../tour/tourSteps.js';
import AppLink from '../ui/AppLink.jsx';
import { GuideIcon } from '../ui/icons.jsx';

/**
 * Barra de separadores (Mapa | Ciclo | Consulta tradicional) posicionada logo acima
 * da consulta tradicional e das vistas de Mapa e Ciclo para alternar facilmente e
 * regressar sempre ao ecrã da consulta tradicional.
 */
export default function ConsultationModeTabs({ activeTab }) {
  const { t } = useI18n();
  const [isTourOpen, setIsTourOpen] = useState(() => !hasSeenTour());

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <nav
          data-tour="workspace-tabs"
          aria-label={t('workspace.navLabel')}
          className="flex w-full flex-wrap items-center gap-1.5 rounded-2xl border border-line bg-surface p-1.5 sm:inline-flex sm:w-auto"
        >
          {WORKSPACE_TABS.map((tab) => {
            const isActive = tab.id === activeTab;
            return (
              <AppLink
                key={tab.id}
                to={tab.to}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-11 flex-1 items-center justify-center rounded-xl px-3 py-2 text-center text-xs font-semibold transition-colors sm:flex-initial sm:px-4 sm:text-sm ${
                  isActive
                    ? 'bg-action text-action-ink shadow-xs'
                    : 'text-ink-muted hover:bg-canvas/70 hover:text-ink'
                }`}
              >
                {t(tab.labelKey)}
              </AppLink>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => setIsTourOpen(true)}
          aria-label={t('tour.startButtonAria')}
          className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3.5 py-1.5 font-display text-xs font-semibold text-ink-muted transition-colors hover:border-aurora-text hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <GuideIcon className="size-4 shrink-0 text-label" />
          <span>{t('tour.startButton')}</span>
        </button>
      </div>

      <GuidedTour mode={activeTab} isOpen={isTourOpen} onClose={() => setIsTourOpen(false)} />
    </>
  );
}
