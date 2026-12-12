import { useState } from 'react';
import { useI18n } from '../../i18n/useI18n.js';
import { ROUTES } from '../../routing/routes.js';
import ButtonLink from '../ui/ButtonLink.jsx';
import Container from '../ui/Container.jsx';
import HeroLiveRadar from './HeroLiveRadar.jsx';
import HeroVideoModal from './HeroVideoModal.jsx';

export default function HeroSection() {
  const { t } = useI18n();
  const [videoOpen, setVideoOpen] = useState(false);

  return (
    <section aria-labelledby="hero-title">
      <Container className="grid items-center gap-8 pt-8 pb-12 sm:pt-14 sm:pb-16 lg:grid-cols-12 lg:gap-10 lg:pt-16 lg:pb-20">
        <div className="lg:col-span-6">
          <h1
            id="hero-title"
            data-reveal
            className="text-4xl leading-[1.02] font-semibold tracking-tight text-ink sm:text-6xl lg:text-7xl"
          >
            AgroKairos
          </h1>

          <p
            className="motion-question mt-5 max-w-xl border-l-aurora pl-4 font-display text-xl leading-snug font-medium text-ink sm:mt-8 sm:pl-5 sm:text-3xl"
            data-reveal
            data-reveal-delay="2"
          >
            <span className="motion-question-text">{t('home.hero.question')}</span>
          </p>

          <p className="mt-4 max-w-lg text-base leading-relaxed text-ink-muted sm:mt-7 sm:text-lg" data-reveal data-reveal-delay="4">
            {t('home.hero.lead')}
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:mt-10 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6 sm:gap-y-3">
            <ButtonLink to={ROUTES.consultation} data-reveal data-reveal-delay="5" className="w-full justify-center sm:w-auto">
              {t('home.hero.cta')}
            </ButtonLink>
            <button
              type="button"
              onClick={() => setVideoOpen(true)}
              data-reveal
              data-reveal-delay="6"
              className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-line bg-surface/90 px-5 py-3 text-sm font-semibold text-ink transition-colors hover:border-aurora-cyan/60 hover:text-aurora-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action sm:min-h-11 sm:w-auto"
            >
              <span
                aria-hidden="true"
                className="inline-flex size-5 items-center justify-center rounded-full bg-aurora-cyan/20 text-[10px] text-aurora-cyan"
              >
                ▶
              </span>
              {t('home.hero.watchVideo')}
            </button>
          </div>
        </div>

        <div
          className="mx-auto w-full max-w-md lg:col-span-6 lg:max-w-none"
          data-reveal="scale"
          data-reveal-delay="2"
          data-inview-scope
        >
          <HeroLiveRadar />
        </div>
      </Container>

      <HeroVideoModal isOpen={videoOpen} onClose={() => setVideoOpen(false)} />
    </section>
  );
}
