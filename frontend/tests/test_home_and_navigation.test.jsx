/**
 * AC-F01 (Home, Radar real & Modal Vídeo) · AC-F02 (Seleção Partilhada) · AC-F09 (i18n PT/EN)
 */
/* global mockApi */
import { describe, it, expect } from 'vitest';
import {
  renderAt, header, navigateTo, switchLanguage, findControl, chooseOption, setDate,
  realOptions, fillAndSubmitConsulta, LABELS, FORBIDDEN_JARGON, SUBMIT_RE,
  screen, within, waitFor, visibleText,
} from './helpers.js';

const VIDEO_ID = 'ZNj6ia1qK0s';

// ---------------------------------------------------------------------------
// AC-F01 — Home
// ---------------------------------------------------------------------------
describe('AC-F01 · Home (/)', () => {
  it('header limpo: links Mapa, Ciclo, Consulta e seletor PT/EN', async () => {
    await renderAt('/');
    const nav = within(header());
    expect(nav.getAllByRole('link', { name: /^\s*mapa\s*$/i }).length).toBeGreaterThanOrEqual(1);
    expect(nav.getAllByRole('link', { name: /^\s*ciclo\s*$/i }).length).toBeGreaterThanOrEqual(1);
    expect(nav.getAllByRole('link', { name: /^\s*consulta\s*$/i }).length).toBeGreaterThanOrEqual(1);
    const langText = visibleText(header());
    expect(langText).toMatch(/\bPT\b/);
    expect(langText).toMatch(/\bEN\b/);
  });

  it('header sem botão duplicado de consulta (nenhum botão/CTA extra além do link de navegação)', async () => {
    await renderAt('/');
    const h = header();
    const consultaButtons = within(h).queryAllByRole('button', { name: /consulta|consultar/i });
    expect(consultaButtons).toHaveLength(0);
    // Desktop + menu mobile podem repetir o link, mas cada href só aparece uma vez por <nav>.
    h.querySelectorAll('nav').forEach((navEl) => {
      const consultaLinks = within(navEl).queryAllByRole('link', { name: /consulta/i });
      expect(consultaLinks.length).toBeLessThanOrEqual(1);
    });
  });

  it('menu mobile: botão acessível com aria-expanded que alterna', async () => {
    const { user } = await renderAt('/');
    const toggle = within(header()).getByRole('button', { name: /menu/i });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });

  it('Radar Interactivo com valores reais de Novembro: 219.5 / 152.9 / 137.6 mm', async () => {
    await renderAt('/');
    const radar = await screen.findByRole('region', { name: /radar/i });
    const text = visibleText(radar);
    expect(text).toMatch(/Huambo/);
    expect(text).toMatch(/Bi[ée]/);
    expect(text).toMatch(/Hu[íi]la/);
    expect(text).toMatch(/219[.,]5\s*mm/);
    expect(text).toMatch(/152[.,]9\s*mm/);
    expect(text).toMatch(/137[.,]6\s*mm/);
  });

  it('Radar associa cada valor à província certa', async () => {
    const { user } = await renderAt('/');
    const radar = await screen.findByRole('region', { name: /radar/i });
    const cases = [['Huambo', /219[.,]5/], ['Bié', /152[.,]9/], ['Huíla', /137[.,]6/]];
    for (const [prov, value] of cases) {
      const control = within(radar).queryAllByRole('button', { name: new RegExp(prov, 'i') })[0]
        ?? within(radar).queryAllByRole('tab', { name: new RegExp(prov, 'i') })[0];
      if (control) {
        await user.click(control);
        await waitFor(() => expect(visibleText(radar)).toMatch(value));
      } else {
        const card = within(radar).getAllByText(new RegExp(prov))[0].closest('li, article, tr, [data-provincia]');
        expect(card, `cartão da província ${prov}`).not.toBeNull();
        expect(visibleText(card)).toMatch(value);
      }
    }
  });

  it('Hero com CTA para Consulta', async () => {
    await renderAt('/');
    const main = screen.getByRole('main');
    const cta = within(main).getAllByRole('link', { name: /consulta|consultar/i })[0];
    expect(cta.getAttribute('href')).toMatch(/\/consulta$/);
  });

  it('Ver Demo abre modal de vídeo acessível (dialog, título, embed do vídeo) e fecha com Escape', async () => {
    const { user } = await renderAt('/');
    expect(screen.queryByRole('dialog')).toBeNull();
    await user.click(screen.getByRole('button', { name: /ver demo/i }));

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveAccessibleName();
    if (dialog.tagName !== 'DIALOG') expect(dialog).toHaveAttribute('aria-modal', 'true');
    const iframe = dialog.querySelector('iframe');
    expect(iframe).not.toBeNull();
    expect(iframe.getAttribute('src')).toContain(VIDEO_ID);
    expect(iframe).toHaveAttribute('title');

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('modal de vídeo fecha pelo botão Fechar e devolve o foco ao Ver Demo', async () => {
    const { user } = await renderAt('/');
    const opener = screen.getByRole('button', { name: /ver demo/i });
    await user.click(opener);
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /fechar|close/i }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(opener).toHaveFocus();
  });

  it('Home sem jargão proibido nem promessas de 100%', async () => {
    await renderAt('/');
    await screen.findByRole('region', { name: /radar/i });
    const text = visibleText();
    FORBIDDEN_JARGON.forEach((re) => expect(text).not.toMatch(re));
  });

  it.each([
    ['/mapa', /mapa/i],
    ['/ciclo', /ciclo/i],
    ['/consulta', /consulta/i],
  ])('navegação do header leva a %s', async (path, nameRe) => {
    const { user } = await renderAt('/');
    await navigateTo(user, nameRe);
    await waitFor(() => expect(window.location.pathname).toBe(path));
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// AC-F02 — Seleção partilhada /mapa → /ciclo → /consulta
// ---------------------------------------------------------------------------
async function selectedText(labelRe) {
  const control = await findControl(labelRe);
  if (control.tagName === 'SELECT') return control.options[control.selectedIndex]?.textContent.trim();
  return control.value;
}

describe('AC-F02 · Seleção partilhada entre /mapa, /ciclo e /consulta', () => {
  it('província, município, cultura e data escolhidos em /mapa mantêm-se em /ciclo e /consulta', async () => {
    const { user } = await renderAt('/mapa');
    await chooseOption(user, LABELS.provincia, 'Huíla');
    await chooseOption(user, LABELS.municipio, 'Matala');
    await chooseOption(user, LABELS.cultura, 'Feijão');
    await setDate(LABELS.data, '2026-12-01');

    await navigateTo(user, /ciclo/i);
    await waitFor(() => expect(window.location.pathname).toBe('/ciclo'));
    await waitFor(async () => expect(await selectedText(LABELS.provincia)).toBe('Huíla'));
    expect(await selectedText(LABELS.municipio)).toBe('Matala');
    expect(await selectedText(LABELS.cultura)).toBe('Feijão');
    expect((await findControl(LABELS.data)).value).toBe('2026-12-01');

    await waitFor(() => {
      const calls = mockApi.callsTo('/api/v1/optimal-planting', 'GET');
      expect(calls.length).toBeGreaterThan(0);
      const last = calls[calls.length - 1];
      expect(last.query.get('provincia')).toBe('Huíla');
      expect(last.query.get('municipio')).toBe('Matala');
      expect(last.query.get('cultura')).toBe('Feijão');
      expect(last.query.get('data_consulta')).toBe('2026-12-01');
    });

    await navigateTo(user, /consulta/i);
    await waitFor(() => expect(window.location.pathname).toBe('/consulta'));
    await waitFor(async () => expect(await selectedText(LABELS.provincia)).toBe('Huíla'));
    expect(await selectedText(LABELS.municipio)).toBe('Matala');
    expect(await selectedText(LABELS.cultura)).toBe('Feijão');
    expect((await findControl(LABELS.data)).value).toBe('2026-12-01');
  });

  it('o município é filtrado pela província e limpo/ajustado ao trocar de província', async () => {
    const { user } = await renderAt('/consulta');
    await chooseOption(user, LABELS.provincia, 'Bié');
    const muni = await findControl(LABELS.municipio);
    await waitFor(() => expect(realOptions(muni)).toHaveLength(9));
    expect(realOptions(muni).map((o) => o.textContent.trim())).toContain('Kuito');

    await chooseOption(user, LABELS.municipio, 'Kuito');
    await chooseOption(user, LABELS.provincia, 'Huambo');
    await waitFor(() => expect(realOptions(muni)).toHaveLength(11));
    expect(await selectedText(LABELS.municipio)).not.toBe('Kuito');
  });

  it('sem pedidos HTTP redundantes: catálogos não são re-pedidos ao navegar entre ecrãs', async () => {
    const { user } = await renderAt('/mapa');
    await findControl(LABELS.provincia);
    await waitFor(() => expect(mockApi.callsTo('/api/v1/map-overview').length).toBeGreaterThan(0));
    await navigateTo(user, /ciclo/i);
    await findControl(LABELS.provincia);
    await navigateTo(user, /consulta/i);
    await findControl(LABELS.provincia);
    await navigateTo(user, /mapa/i);
    await findControl(LABELS.provincia);

    const count = (p) => mockApi.callsTo(p).length;
    expect(count('/api/v1/provinces')).toBeLessThanOrEqual(1);
    expect(count('/api/v1/crops')).toBeLessThanOrEqual(1);

    const muniKeys = mockApi.callsTo('/api/v1/municipalities').map((c) => c.query.get('provincia'));
    expect(new Set(muniKeys).size).toBe(muniKeys.length);
  });

  it('/consulta não dispara /evaluate nem /advisory sem submissão explícita', async () => {
    await renderAt('/consulta');
    await findControl(LABELS.provincia);
    await new Promise((r) => setTimeout(r, 50));
    expect(mockApi.callsTo('/api/v1/evaluate')).toHaveLength(0);
    expect(mockApi.callsTo('/api/v1/advisory')).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// AC-F09 — i18n PT ↔ EN
// ---------------------------------------------------------------------------
describe('AC-F09 · Troca de idioma PT ↔ EN', () => {
  it('PT é o predefinido e o header traduz-se para EN (Map, Cycle) e volta a PT', async () => {
    const { user } = await renderAt('/');
    expect(within(header()).getAllByRole('link', { name: /^\s*mapa\s*$/i }).length).toBeGreaterThan(0);

    await switchLanguage(user, 'en');
    await waitFor(() => expect(within(header()).getAllByRole('link', { name: /^\s*map\s*$/i }).length).toBeGreaterThan(0));
    expect(within(header()).getAllByRole('link', { name: /^\s*cycle\s*$/i }).length).toBeGreaterThan(0);
    expect(within(header()).queryAllByRole('link', { name: /^\s*mapa\s*$/i })).toHaveLength(0);
    expect(document.documentElement.lang).toMatch(/^en/);

    await switchLanguage(user, 'pt');
    await waitFor(() => expect(within(header()).getAllByRole('link', { name: /^\s*mapa\s*$/i }).length).toBeGreaterThan(0));
    expect(document.documentElement.lang).toMatch(/^pt/);
  });

  it('em EN a Consulta envia lang=en no corpo de /evaluate e /advisory', async () => {
    const { user } = await renderAt('/consulta');
    await switchLanguage(user, 'en');
    // `Milho` casa pelo value canónico do <option>, mesmo que o rótulo esteja traduzido (Maize).
    await fillAndSubmitConsulta(user, { cultura: 'Milho' });
    await waitFor(() => {
      expect(mockApi.callsTo('/api/v1/evaluate', 'POST').length).toBeGreaterThan(0);
      expect(mockApi.callsTo('/api/v1/advisory', 'POST').length).toBeGreaterThan(0);
    });
    const ev = mockApi.callsTo('/api/v1/evaluate', 'POST').at(-1);
    const adv = mockApi.callsTo('/api/v1/advisory', 'POST').at(-1);
    expect(ev.body.lang).toBe('en');
    expect(adv.body.lang).toBe('en');
    expect(ev.body.cultura).toBe('Milho'); // valor canónico do domínio, nunca o rótulo traduzido
    await waitFor(() => expect(visibleText()).toMatch(/Plant in the next days/));
  });

  it('em PT a Consulta envia lang=pt', async () => {
    const { user } = await renderAt('/consulta');
    await fillAndSubmitConsulta(user);
    await waitFor(() => expect(mockApi.callsTo('/api/v1/evaluate', 'POST').length).toBeGreaterThan(0));
    expect(mockApi.callsTo('/api/v1/evaluate', 'POST').at(-1).body.lang).toBe('pt');
    expect(mockApi.callsTo('/api/v1/advisory', 'POST').at(-1).body.lang).toBe('pt');
  });

  it('trocar para EN no /mapa re-consulta map-overview com lang=en e traduz o botão de submissão da Consulta', async () => {
    const { user } = await renderAt('/mapa');
    await waitFor(() => expect(mockApi.callsTo('/api/v1/map-overview').length).toBeGreaterThan(0));
    await switchLanguage(user, 'en');
    await waitFor(() => expect(mockApi.callsTo('/api/v1/map-overview').at(-1).query.get('lang')).toBe('en'));

    await navigateTo(user, /consult/i);
    const submit = await within(screen.getByRole('main')).findByRole('button', { name: SUBMIT_RE });
    expect(submit.textContent).not.toMatch(/consultar|avaliar|analisar/i);
  });

  it('após trocar para EN, a Home continua sem jargão proibido nem 100%', async () => {
    const { user } = await renderAt('/');
    await switchLanguage(user, 'en');
    await waitFor(() => expect(document.documentElement.lang).toMatch(/^en/));
    const text = visibleText();
    FORBIDDEN_JARGON.forEach((re) => expect(text).not.toMatch(re));
  });
});
