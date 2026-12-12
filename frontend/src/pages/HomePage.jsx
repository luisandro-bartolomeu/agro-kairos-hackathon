import { useRef, useState } from 'react';
import { useI18n } from '../i18n/I18nContext.jsx';
import HeroLiveRadar from '../components/home/HeroLiveRadar.jsx';
import HeroVideoModal from '../components/home/HeroVideoModal.jsx';

const SCENARIOS = [
  {
    status: 'FAVORAVEL',
    cls: 'ak-status-favoravel',
    pt: { place: 'Huambo · Novembro', text: 'Chuva regular e solo húmido na raiz: semear nos próximos dias.' },
    en: { place: 'Huambo · November', text: 'Regular rain and moist root zone: plant in the coming days.' },
  },
  {
    status: 'AGUARDAR',
    cls: 'ak-status-aguardar',
    pt: { place: 'Bié · Outubro', text: 'Primeiras chuvas ainda irregulares: esperar pela confirmação.' },
    en: { place: 'Bié · October', text: 'First rains still irregular: wait for confirmation.' },
  },
  {
    status: 'DESFAVORAVEL',
    cls: 'ak-status-desfavoravel',
    pt: { place: 'Huíla · Julho (Cacimbo)', text: 'Solo seco e sem chuva prevista: guardar a semente.' },
    en: { place: 'Huíla · July (dry season)', text: 'Dry soil and no rain forecast: keep the seed.' },
  },
];

const SOURCES = [
  { name: 'NASA GPM IMERG', pt: 'Chuva diária por satélite, 2000–2024', en: 'Daily satellite rainfall, 2000–2024' },
  { name: 'NASA SMAP L4', pt: 'Humidade do solo na zona das raízes', en: 'Root-zone soil moisture' },
  { name: 'Copernicus Sentinel-2', pt: 'Imagem real a 10 m', en: 'Real imagery at 10 m' },
  { name: 'Previsão meteorológica', en_name: 'Weather forecast', pt: 'Chuva prevista para 7 dias', en: '7-day rain forecast' },
];

export default function HomePage() {
  const { t, lang } = useI18n();
  const [videoOpen, setVideoOpen] = useState(false);
  const demoRef = useRef(null);

  const closeVideo = () => {
    setVideoOpen(false);
    demoRef.current?.focus();
  };

  return (
    <>
      <section className="ak-container grid gap-10 pt-10 pb-12 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:items-center">
        <div className="flex flex-col gap-5">
          <p className="ak-eyebrow">{t('home.eyebrow')}</p>
          <h1 className="text-3xl font-bold sm:text-5xl">
            <span className="ak-gradient-text">AgroKairos.</span> {t('home.title')}
          </h1>
          <p className="ak-muted max-w-xl text-base sm:text-lg">{t('home.lead')}</p>
          <div className="flex flex-wrap gap-3">
            <a href="/consulta" className="ak-btn ak-btn-primary">
              {t('home.cta')}
            </a>
            <button ref={demoRef} type="button" className="ak-btn ak-btn-secondary" onClick={() => setVideoOpen(true)}>
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
                <path fill="currentColor" d="M8 5.5v13l11-6.5-11-6.5Z" />
              </svg>
              {t('home.demo')}
            </button>
          </div>
        </div>
        <HeroLiveRadar />
      </section>

      <section aria-labelledby="ak-scenarios" className="ak-container py-10">
        <h2 id="ak-scenarios" className="text-2xl font-semibold">
          {t('home.scenariosTitle')}
        </h2>
        <ul className="mt-5 grid gap-4 md:grid-cols-3">
          {SCENARIOS.map((s) => (
            <li key={s.status} className="ak-panel flex flex-col gap-3 p-5">
              <span className={`ak-badge self-start ${s.cls}`}>{t(`status.${s.status}`)}</span>
              <p className="ak-mono text-sm text-[var(--color-telemetry-cyan)]">{s[lang].place}</p>
              <p>{s[lang].text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="ak-sources" className="ak-container py-10">
        <h2 id="ak-sources" className="text-2xl font-semibold">
          {t('common.sources')}
        </h2>
        <p className="ak-muted mt-2 max-w-3xl">{t('home.sourcesLead')}</p>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SOURCES.map((s) => (
            <li key={s.name} className="rounded-xl border border-[var(--color-panel-border)] p-4">
              <p className="font-semibold">{lang === 'en' && s.en_name ? s.en_name : s.name}</p>
              <p className="ak-muted text-sm">{s[lang]}</p>
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <a href="/mapa" className="ak-btn ak-btn-secondary">
            {t('nav.map')} →
          </a>
          <a href="/ciclo" className="ak-btn ak-btn-secondary">
            {t('nav.cycle')} →
          </a>
        </div>
      </section>

      {videoOpen ? <HeroVideoModal onClose={closeVideo} /> : null}
    </>
  );
}
