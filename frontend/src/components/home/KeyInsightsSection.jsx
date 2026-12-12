import { useI18n } from '../../i18n/useI18n.js';
import { SECTION_IDS } from '../../routing/routes.js';
import Container from '../ui/Container.jsx';
import { SparkInsightIcon } from '../ui/icons.jsx';
import SectionPill from '../ui/SectionPill.jsx';

const INSIGHT_KEYS = ['item1', 'item2', 'item3', 'item4'];

export default function KeyInsightsSection() {
  const { t } = useI18n();

  return (
    <section id={SECTION_IDS.insights} aria-labelledby="descobertas-titulo" className="border-t border-line bg-surface/35">
      <Container className="py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <SectionPill icon={<SparkInsightIcon className="size-3.5" />}>
            {t('home.insights.pill')}
          </SectionPill>

          <h2
            id="descobertas-titulo"
            className="mt-5 font-display text-3xl leading-tight font-semibold tracking-tight sm:text-4xl lg:text-5xl"
            data-reveal
          >
            <span className="text-label">{t('home.insights.titleHighlight')}</span>{' '}
            <span className="text-ink">{t('home.insights.titleRest')}</span>
          </h2>
        </div>

        <div className="mt-12 rounded-2xl border border-line bg-surface p-6 sm:p-8 lg:p-10" data-reveal>
          <div className="flex items-center gap-3 border-b border-line pb-5">
            <SparkInsightIcon className="size-6 shrink-0 text-label" />
            <h3 className="font-display text-xl font-semibold text-ink sm:text-2xl">
              {t('home.insights.cardTitle')}
            </h3>
          </div>

          <div className="mt-7 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {INSIGHT_KEYS.map((key) => (
              <div key={key}>
                <h4 className="font-display text-lg font-semibold text-ink">
                  {t(`home.insights.${key}Title`)}
                </h4>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {t(`home.insights.${key}Text`)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
