import { useId, useRef, useState } from 'react';
import { useI18n } from '../../i18n/useI18n.js';
import { NAV_ITEMS, ROUTES, normalizePathname } from '../../routing/routes.js';
import AppLink from '../ui/AppLink.jsx';
import BrandMark from '../ui/BrandMark.jsx';
import Container from '../ui/Container.jsx';
import { CloseIcon, MenuIcon } from '../ui/icons.jsx';
import LanguageSelector from './LanguageSelector.jsx';

// Página actual: texto ink (mais claro que os restantes, ink-muted) + barra Aurora decorativa.
// A barra nunca é a única pista: a mudança de cor do texto e aria-current também a indicam.
const NAV_LINK =
  'rounded-sm text-[13px] font-medium whitespace-nowrap text-ink-muted transition-colors hover:text-interactive ' +
  'aria-[current=page]:text-ink aria-[current=page]:indicator-aurora';

/** Só ligações para páginas (não âncoras) recebem aria-current="page". */
function isCurrentPage(to, currentPath) {
  return !to.includes('#') && normalizePathname(to) === normalizePathname(currentPath);
}

export default function SiteHeader({ currentPath }) {
  const { t } = useI18n();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuId = useId();
  const menuButtonRef = useRef(null);

  const closeMenu = () => setIsMenuOpen(false);

  const handleKeyDown = (event) => {
    if (event.key === 'Escape' && isMenuOpen) {
      setIsMenuOpen(false);
      menuButtonRef.current?.focus();
    }
  };

  return (
    <header className="border-b border-line bg-canvas" onKeyDown={handleKeyDown}>
      <Container className="flex h-18 max-w-7xl items-center justify-between gap-4 sm:gap-5">
        <AppLink
          to={ROUTES.home}
          onClick={closeMenu}
          className="flex shrink-0 items-center gap-2.5 rounded-sm text-ink"
        >
          <BrandMark className="size-8 shrink-0" />
          <span className="font-display text-xl leading-none font-semibold tracking-tight whitespace-nowrap">
            AgroKairos
          </span>
          <span className="sr-only">{t('header.homeLink')}</span>
        </AppLink>

        {/* Navegação completa a partir de 1280 px (xl): abaixo disso usa o menu móvel. */}
        <div className="hidden min-w-0 items-center xl:flex">
          <nav aria-label={t('header.navLabel')}>
            <ul className="flex items-center gap-4 2xl:gap-6">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <AppLink
                    to={item.to}
                    className={NAV_LINK}
                    aria-current={isCurrentPage(item.to, currentPath) ? 'page' : undefined}
                  >
                    {t(item.labelKey)}
                  </AppLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Selector de idioma: sempre visível no header, em qualquer largura. */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <LanguageSelector />
          <button
            ref={menuButtonRef}
            type="button"
            className="-mr-2 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full px-2.5 text-sm font-semibold text-ink sm:px-3 xl:hidden"
            aria-expanded={isMenuOpen}
            aria-controls={menuId}
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            {isMenuOpen ? <CloseIcon className="size-5" /> : <MenuIcon className="size-5" />}
            {/* Texto visível a partir de 640 px; abaixo, só o ícone (o nome acessível mantém-se). */}
            <span className="sr-only sm:not-sr-only">
              {isMenuOpen ? t('header.menuClose') : t('header.menuOpen')}
            </span>
          </button>
        </div>
      </Container>

      <div id={menuId} hidden={!isMenuOpen} className="border-t border-line xl:hidden">
        <Container as="nav" aria-label={t('header.navMobileLabel')} className="py-4">
          <ul className="divide-y divide-line">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <AppLink
                  to={item.to}
                  onClick={closeMenu}
                  className="flex min-h-12 items-center text-base font-medium text-ink aria-[current=page]:text-interactive"
                  aria-current={isCurrentPage(item.to, currentPath) ? 'page' : undefined}
                >
                  {t(item.labelKey)}
                </AppLink>
              </li>
            ))}
          </ul>
        </Container>
      </div>
    </header>
  );
}
