import { useCallback, useEffect, useState } from 'react';
import { I18nProvider, useI18n } from './i18n/I18nContext.jsx';
import { ExplorerSelectionProvider } from './contexts/ExplorerSelectionContext.jsx';
import Header from './components/layout/Header.jsx';
import Footer from './components/layout/Footer.jsx';
import HomePage from './pages/HomePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import MapExplorerPage from './pages/MapExplorerPage.jsx';
import CycleExplorerPage from './pages/CycleExplorerPage.jsx';
import ConsultationPage from './pages/ConsultationPage.jsx';

const ROUTES = {
  '/': HomePage,
  '/mapa': MapExplorerPage,
  '/ciclo': CycleExplorerPage,
  '/consulta': ConsultationPage,
};

function normalizePath(pathname) {
  const clean = pathname.replace(/\/+$/, '');
  return clean === '' ? '/' : clean;
}

function useHistoryPath() {
  const [path, setPath] = useState(() => normalizePath(window.location.pathname));

  useEffect(() => {
    const onPop = () => setPath(normalizePath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((to) => {
    const url = new URL(to, window.location.origin);
    const next = normalizePath(url.pathname);
    if (`${url.pathname}${url.search}${url.hash}` !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      window.history.pushState({}, '', `${url.pathname}${url.search}${url.hash}`);
    }
    setPath(next);
    if (url.hash) {
      document.getElementById(url.hash.slice(1))?.scrollIntoView?.();
    } else {
      window.scrollTo(0, 0);
    }
  }, []);

  useEffect(() => {
    const onClick = (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return;
      const href = anchor.getAttribute('href');
      if (!href || !href.startsWith('/') || href.startsWith('//')) return;
      event.preventDefault();
      navigate(href);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [navigate]);

  return path;
}

function Shell() {
  const path = useHistoryPath();
  const { t } = useI18n();
  const Page = ROUTES[path] ?? NotFoundPage;

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#conteudo"
        className="ak-skip-link"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('conteudo')?.focus();
        }}
      >
        {t('nav.skip')}
      </a>
      <Header path={path} />
      <main id="conteudo" tabIndex={-1} className="flex-1 outline-none">
        <Page key={path} />
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <ExplorerSelectionProvider>
        <Shell />
      </ExplorerSelectionProvider>
    </I18nProvider>
  );
}
