import { useState } from 'react';
import { useExplorerSelection } from '../../hooks/useExplorerSelection.js';
import { useI18n } from '../../i18n/useI18n.js';
import { ROUTES, SECTION_IDS } from '../../routing/routes.js';
import ButtonLink from '../ui/ButtonLink.jsx';
import Container from '../ui/Container.jsx';
import { CompassMapIcon } from '../ui/icons.jsx';
import SectionPill from '../ui/SectionPill.jsx';

const SCENARIOS = [
  { id: 'case1', number: 1, province: 'Huambo', municipality: 'Caála', crop: 'Milho' },
  { id: 'case2', number: 2, province: 'Bié', municipality: 'Kuito', crop: 'Feijão' },
  { id: 'case3', number: 3, province: 'Huíla', municipality: 'Matala', crop: 'Soja' },
];

export default function RealScenariosSection() {
  const { t } = useI18n();
  const { updateSelection } = useExplorerSelection();
  const [activeIndex, setActiveIndex] = useState(0);

  const current = SCENARIOS[activeIndex];
  const applyScenarioSelection = () => {
    updateSelection({
      province: current.province,
      municipality: current.municipality,
      crop: current.crop,
    });
  };

  return (
    <section id={SECTION_IDS.scenarios} aria-labelledby="cenarios-titulo" className="border-t border-line">
      <Container className="py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <SectionPill icon={<CompassMapIcon className="size-3.5" />}>
            {t('home.scenarios.pill')}
          </SectionPill>

          <h2
            id="cenarios-titulo"
            className="mt-5 font-display text-3xl leading-tight font-semibold tracking-tight sm:text-4xl lg:text-5xl"
            data-reveal
          >
            <span className="text-ink">{t('home.scenarios.titleHighlight')}</span>{' '}
            <span className="text-label">{t('home.scenarios.titleRest')}</span>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base" data-reveal>
            {t('home.scenarios.note')}
          </p>
        </div>

        <div className="mx-auto mt-12 max-w-4xl rounded-2xl border border-line bg-surface p-6 sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-xs font-semibold tracking-wider text-label uppercase">
              {t('home.scenarios.casePrefix', { number: current.number })} · {activeIndex + 1} / {SCENARIOS.length}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={t('home.scenarios.prevCase')}
                onClick={() => setActiveIndex((i) => (i - 1 + SCENARIOS.length) % SCENARIOS.length)}
                className="inline-flex size-10 cursor-pointer items-center justify-center rounded-xl border border-line-strong bg-canvas text-base font-semibold text-ink transition-colors hover:border-aurora-text hover:text-interactive focus-visible:outline-2 focus-visible:outline-focus"
              >
                ‹
              </button>
              <button
                type="button"
                aria-label={t('home.scenarios.nextCase')}
                onClick={() => setActiveIndex((i) => (i + 1) % SCENARIOS.length)}
                className="inline-flex size-10 cursor-pointer items-center justify-center rounded-xl border border-line-strong bg-canvas text-base font-semibold text-ink transition-colors hover:border-aurora-text hover:text-interactive focus-visible:outline-2 focus-visible:outline-focus"
              >
                ›
              </button>
            </div>
          </div>

          <h3 className="mt-4 font-display text-2xl leading-snug font-semibold text-ink sm:text-3xl">
            {t(`home.scenarios.items.${current.id}.title`)}
          </h3>

          <p className="mt-3 text-sm font-semibold text-label">
            {t('home.scenarios.focusLabel')}{' '}
            <span className="font-normal text-ink">
              {t(`home.scenarios.items.${current.id}.focus`)}
            </span>
          </p>

          <p className="mt-3 text-base leading-relaxed text-ink-muted">
            {t(`home.scenarios.items.${current.id}.description`)}
          </p>

          <p className="mt-3 text-sm leading-relaxed text-status-wait">
            <strong className="font-semibold">{t('home.scenarios.riskLabel')}</strong>{' '}
            {t(`home.scenarios.items.${current.id}.risk`)}
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <ButtonLink to={ROUTES.map} onClick={applyScenarioSelection} className="w-full justify-center sm:w-auto">
              {t('home.scenarios.openMap')}
            </ButtonLink>
            <ButtonLink to={ROUTES.cycle} variant="outline" onClick={applyScenarioSelection} className="w-full justify-center sm:w-auto">
              {t('home.scenarios.openCycle')}
            </ButtonLink>
          </div>
        </div>
      </Container>
    </section>
  );
}
