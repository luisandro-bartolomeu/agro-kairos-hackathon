import { useRef, useState } from 'react';
import ConsultationForm from '../components/forms/ConsultationForm.jsx';
import ConsultationModeTabs from '../components/layout/ConsultationModeTabs.jsx';
import ResultsArea from '../components/results/ResultsArea.jsx';
import Container from '../components/ui/Container.jsx';
import Eyebrow from '../components/ui/Eyebrow.jsx';
import { useCatalogOptions } from '../hooks/useCatalogOptions.js';
import { useConsultation } from '../hooks/useConsultation.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useI18n } from '../i18n/useI18n.js';
import { getCrops, getProvinces } from '../services/catalog.js';
import { getLocalIsoDate } from '../utils/dates.js';
import { isSameConsultation } from '../utils/report.js';

const STACKED_LAYOUT_QUERY = '(max-width: 1023px)';

/** Em ecrãs estreitos os resultados ficam abaixo do formulário: trazê-los à vista. */
function revealResults(heading) {
  if (!heading || !window.matchMedia?.(STACKED_LAYOUT_QUERY).matches) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  heading.scrollIntoView?.({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
}

export default function ConsultationPage() {
  const { t, language } = useI18n();
  useDocumentTitle(t('documentTitle.consultation'));

  // Data de referência fixada ao abrir a página (data local do dispositivo).
  const [today] = useState(() => getLocalIsoDate());
  const provinces = useCatalogOptions(getProvinces);
  const crops = useCatalogOptions(getCrops);
  const consultation = useConsultation();
  const resultsHeadingRef = useRef(null);
  // Valores actuais do formulário (só depois de o utilizador mexer), para detectar quando já não
  // correspondem à consulta apresentada no relatório.
  const [draftValues, setDraftValues] = useState(null);
  const isStale =
    consultation.submittedParams !== null &&
    draftValues !== null &&
    !isSameConsultation(draftValues, consultation.submittedParams);

  const handleSubmit = (params) => {
    const started = consultation.submit(params, { language });
    if (started) {
      setDraftValues(params);
      requestAnimationFrame(() => revealResults(resultsHeadingRef.current));
    }
  };

  return (
    <Container className="py-14 lg:py-20">
      <ConsultationModeTabs activeTab="consultation" />

      <header className="max-w-3xl">
        <Eyebrow className="font-display" data-reveal>
          {t('consultation.eyebrow')}
        </Eyebrow>
        <h1 data-reveal data-reveal-delay="1" className="mt-5 text-4xl leading-[1.08] font-semibold tracking-tight text-ink sm:text-5xl">
          {t('consultation.title')}
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-ink-muted" data-reveal data-reveal-delay="2">
          {t('consultation.lead')}
        </p>
      </header>

      <div className="mt-12 grid gap-14 lg:mt-16 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5 xl:col-span-4">
          <div
            data-tour="consultation-form"
            className="rounded-2xl bg-surface px-5 py-7 sm:px-7 lg:sticky lg:top-8"
            data-reveal
            data-reveal-delay="3"
          >
            <ConsultationForm
              provinces={provinces}
              crops={crops}
              today={today}
              isPending={consultation.isPending}
              onSubmit={handleSubmit}
              onValuesChange={setDraftValues}
              lastSubmitted={consultation.submittedParams}
              isStale={isStale}
            />
          </div>
        </div>

        <div data-tour="consultation-results" className="lg:col-span-7 xl:col-span-8">
          <ResultsArea
            submittedParams={consultation.submittedParams}
            advisory={consultation.advisory}
            evaluate={consultation.evaluate}
            crops={crops}
            onRetry={consultation.retrySource}
            onRequestAdvisoryLanguage={consultation.requestAdvisoryInLanguage}
            onRequestEvaluateLanguage={consultation.requestEvaluateInLanguage}
            today={today}
            headingRef={resultsHeadingRef}
            isStale={isStale}
          />
        </div>
      </div>
    </Container>
  );
}
