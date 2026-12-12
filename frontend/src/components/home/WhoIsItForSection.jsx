import fieldExtensionImg from '../../assets/angola-field-extension.jpg';
import { useI18n } from '../../i18n/useI18n.js';
import { SECTION_IDS } from '../../routing/routes.js';
import Container from '../ui/Container.jsx';
import { UsersGroupIcon } from '../ui/icons.jsx';
import SectionPill from '../ui/SectionPill.jsx';

const AUDIENCES = ['audience1', 'audience2', 'audience3'];

export default function WhoIsItForSection() {
  const { t } = useI18n();

  return (
    <section id={SECTION_IDS.whoIsItFor} aria-labelledby="para-quem-titulo" className="border-t border-line bg-surface/40">
      <Container className="grid items-center gap-8 py-12 sm:gap-12 sm:py-16 lg:grid-cols-12 lg:gap-16 lg:py-24">
        <figure
          className="relative overflow-hidden rounded-2xl border border-line bg-surface lg:col-span-6"
          data-reveal="scale"
        >
          <img
            src={fieldExtensionImg}
            alt={t('home.whoIsItFor.imageAlt')}
            className="aspect-[4/3] w-full object-cover"
            loading="lazy"
          />
          <figcaption className="border-t border-line bg-surface/95 px-4 py-2.5 font-mono text-xs text-ink-muted">
            {t('home.whoIsItFor.imageCaption')}
          </figcaption>
        </figure>

        <div className="lg:col-span-6">
          <SectionPill icon={<UsersGroupIcon className="size-3.5" />}>
            {t('home.whoIsItFor.pill')}
          </SectionPill>

          <h2
            id="para-quem-titulo"
            className="mt-5 font-display text-3xl leading-tight font-semibold tracking-tight sm:text-4xl"
            data-reveal
          >
            <span className="text-label">{t('home.whoIsItFor.titleHighlight')}</span>{' '}
            <span className="text-ink">{t('home.whoIsItFor.titleRest')}</span>
          </h2>

          <ul className="mt-8 space-y-6">
            {AUDIENCES.map((key, index) => (
              <li
                key={key}
                className="border-l-2 border-aurora-text/60 pl-4"
                data-reveal
                data-reveal-delay={String(index + 1)}
              >
                <h3 className="font-display text-xl font-semibold text-ink">
                  {t(`home.whoIsItFor.${key}Title`)}
                </h3>
                <p className="mt-1.5 text-base leading-relaxed text-ink-muted">
                  {t(`home.whoIsItFor.${key}Text`)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
