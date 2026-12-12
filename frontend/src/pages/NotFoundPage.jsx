import { useI18n } from '../i18n/I18nContext.jsx';

export default function NotFoundPage() {
  const { t } = useI18n();
  return (
    <section className="ak-container flex flex-col items-start gap-4 py-20">
      <p className="ak-eyebrow">404</p>
      <h1 className="text-3xl font-bold sm:text-4xl">{t('common.notFound')}</h1>
      <a href="/" className="ak-btn ak-btn-primary">
        {t('common.backHome')}
      </a>
    </section>
  );
}
