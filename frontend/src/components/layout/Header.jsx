import { useEffect, useId, useState } from 'react';
import { useI18n } from '../../i18n/I18nContext.jsx';

const LINKS = [
  { href: '/mapa', key: 'nav.map' },
  { href: '/ciclo', key: 'nav.cycle' },
  { href: '/consulta', key: 'nav.consult' },
];

function NavLinks({ path, t, onNavigate, vertical = false }) {
  return (
    <ul className={vertical ? 'flex flex-col gap-1' : 'flex items-center gap-1'}>
      {LINKS.map((link) => {
        const active = path === link.href;
        return (
          <li key={link.href}>
            <a
              href={link.href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={`block rounded-lg px-3 py-2 font-medium no-underline transition-colors ${
                active
                  ? 'bg-[var(--color-panel)] text-[var(--color-orbital-white)]'
                  : 'text-[var(--color-muted)] hover:bg-[var(--color-panel)] hover:text-[var(--color-orbital-white)]'
              }`}
            >
              {t(link.key)}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

function LanguageSwitch() {
  const { lang, setLang, t } = useI18n();
  return (
    <div role="group" aria-label={t('nav.language')} className="flex rounded-lg border border-[var(--color-panel-border)] p-0.5">
      {['pt', 'en'].map((code) => (
        <button
          key={code}
          type="button"
          aria-pressed={lang === code}
          onClick={() => setLang(code)}
          className={`ak-mono min-h-9 min-w-10 rounded-md px-2 text-sm font-semibold ${
            lang === code ? 'bg-[var(--color-aurora-2)] text-white' : 'text-[var(--color-muted)] hover:text-[var(--color-orbital-white)]'
          }`}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

export default function Header({ path }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-panel-border)] bg-[rgb(8_15_30/0.88)] backdrop-blur">
      <div className="ak-container flex h-16 items-center justify-between gap-3">
        <a href="/" onClick={close} className="flex items-center gap-2 text-[var(--color-orbital-white)] no-underline" aria-label="AgroKairos — início">
          <img src="/favicon.svg" alt="" width="32" height="32" className="h-8 w-8" />
          <span className="text-lg font-bold tracking-tight">
            Agro<span className="text-[var(--color-telemetry-cyan)]">Kairos</span>
          </span>
        </a>

        <nav aria-label={t('nav.mainNav')} className="hidden md:block">
          <NavLinks path={path} t={t} />
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitch />
          <button
            type="button"
            className="ak-btn ak-btn-ghost min-h-10 px-2.5 md:hidden"
            aria-expanded={open}
            aria-controls={menuId}
            aria-label={open ? t('nav.closeMenu') : t('nav.menu')}
            onClick={() => setOpen((v) => !v)}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-6 w-6">
              {open ? (
                <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="M6 6l12 12M18 6 6 18" />
              ) : (
                <path fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {open ? (
        <nav id={menuId} aria-label={t('nav.mainNav')} className="ak-container border-t border-[var(--color-panel-border)] pb-4 pt-2 md:hidden">
          <NavLinks path={path} t={t} onNavigate={close} vertical />
        </nav>
      ) : null}
    </header>
  );
}
