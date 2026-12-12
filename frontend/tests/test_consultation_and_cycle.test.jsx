/**
 * AC-F04 (Ciclo 52s & Risco IMERG) · AC-F05 (Consulta paralela & rigor N/100 + FallbackNotice)
 * AC-F06 (Áudio & fallback voz) · AC-F07 (Relatório) · AC-F10 (Anti-XSS & Metadados)
 */
import { describe, it, expect, vi } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import {
  renderAt, chooseOption, setDate, fillAndSubmitConsulta, findControl, LABELS, FORBIDDEN_JARGON,
  screen, within, waitFor, visibleText,
} from './helpers.js';

/* global mockApi */
const disableSpeech = () => globalThis.disableSpeech();

const HERE = dirname(fileURLToPath(import.meta.url));
const FRONTEND_ROOT = resolve(HERE, '..');

const AUDIO_RE = /[áa]udio|ouvir|listen|audio/i;
const STOP_RE = /parar|stop/i;
const REPORT_RE = /relat[óo]rio|report/i;

async function submitDefault(user, overrides = {}) {
  await fillAndSubmitConsulta(user, overrides);
  await waitFor(() => expect(visibleText()).toMatch(/\d+\s*\/\s*100/));
}

function findFallbackNotice() {
  return screen.queryAllByRole('status').find((el) => /climatologia|hist[óo]ric|fallback|offline|local|historical/i.test(el.textContent))
    ?? screen.queryAllByRole('note').find((el) => /climatologia|hist[óo]ric|fallback|offline|local|historical/i.test(el.textContent))
    ?? document.querySelector('[data-testid="fallback-notice"]');
}

// ---------------------------------------------------------------------------
// AC-F04 — /ciclo
// ---------------------------------------------------------------------------
describe('AC-F04 · /ciclo — 52 semanas, janela recomendada e risco de falsa partida', () => {
  it('chama /api/v1/optimal-planting com provincia, cultura, municipio, data_consulta e lang', async () => {
    await renderAt('/ciclo');
    await waitFor(() => expect(mockApi.callsTo('/api/v1/optimal-planting', 'GET').length).toBeGreaterThan(0));
    const q = mockApi.callsTo('/api/v1/optimal-planting').at(-1).query;
    ['provincia', 'cultura', 'municipio', 'data_consulta', 'lang'].forEach((k) => expect(q.get(k), k).toBeTruthy());
  });

  it('desenha as 52 semanas do ciclo anual em SVG', async () => {
    await renderAt('/ciclo');
    const main = screen.getByRole('main');
    await waitFor(() => {
      const weeks = main.querySelectorAll('svg [data-semana], svg [data-week]');
      expect(weeks).toHaveLength(52);
    });
  });

  it('mostra a janela recomendada devolvida pela API', async () => {
    await renderAt('/ciclo');
    await waitFor(() => {
      const text = visibleText(screen.getByRole('main'));
      expect(text).toMatch(/janela recomendada/i);
      expect(text).toMatch(/15[\s/.-]*(nov|11)/i);
      expect(text).toMatch(/13[\s/.-]*(dez|12)/i);
    });
  });

  it('Huíla → risco de falsa partida 38%, "9 de 24 épocas" e IC90 21–57%', async () => {
    const { user } = await renderAt('/ciclo');
    await chooseOption(user, LABELS.provincia, 'Huíla');
    await chooseOption(user, LABELS.municipio, 'Lubango');

    await waitFor(() => expect(mockApi.callsTo('/api/v1/optimal-planting').at(-1).query.get('provincia')).toBe('Huíla'));
    const card = await screen.findByRole('region', { name: /falsa partida|false start/i });
    await waitFor(() => {
      const text = visibleText(card);
      expect(text).toMatch(/\b38\s*%/);
      expect(text).toMatch(/9 de 24 [ée]pocas/i);
      expect(text).toMatch(/21\s*[–-]\s*57\s*%/);
    });
  });

  it('Huambo → 0% e "0 de 24 épocas" (sem herdar valores de outra província)', async () => {
    const { user } = await renderAt('/ciclo');
    await chooseOption(user, LABELS.provincia, 'Huíla');
    await screen.findByText(/9 de 24 [ée]pocas/i);
    await chooseOption(user, LABELS.provincia, 'Huambo');
    const card = await screen.findByRole('region', { name: /falsa partida|false start/i });
    await waitFor(() => {
      const text = visibleText(card);
      expect(text).toMatch(/0 de 24 [ée]pocas/i);
      expect(text).not.toMatch(/\b38\s*%/);
    });
  });

  it('pedido pendente é cancelado (AbortController) ao mudar de província e não sobrescreve o novo', async () => {
    // O pedido do Bié fica pendurado; o do Huíla responde logo.
    mockApi.on('/api/v1/optimal-planting', async (req, fb) => {
      if (req.query.get('provincia') === 'Bié') await new Promise((r) => setTimeout(r, 300));
      return fb();
    });
    const { user } = await renderAt('/ciclo');
    await waitFor(() => expect(mockApi.callsTo('/api/v1/optimal-planting').length).toBeGreaterThan(0));
    await chooseOption(user, LABELS.provincia, 'Bié');
    await waitFor(() => expect(mockApi.callsTo('/api/v1/optimal-planting').some((c) => c.query.get('provincia') === 'Bié')).toBe(true));
    await chooseOption(user, LABELS.provincia, 'Huíla');
    await waitFor(() => expect(mockApi.callsTo('/api/v1/optimal-planting').at(-1).query.get('provincia')).toBe('Huíla'));

    const calls = mockApi.callsTo('/api/v1/optimal-planting');
    calls.forEach((c) => expect(c.signal, 'pedido sem AbortSignal').toBeDefined());
    const bie = calls.find((c) => c.query.get('provincia') === 'Bié');
    await waitFor(() => expect(bie.signal.aborted).toBe(true));

    // Depois de o pedido lento expirar, o ecrã continua a mostrar Huíla.
    await new Promise((r) => setTimeout(r, 350));
    expect(visibleText(screen.getByRole('main'))).toMatch(/9 de 24 [ée]pocas/i);
  });
});

// ---------------------------------------------------------------------------
// AC-F05 — /consulta
// ---------------------------------------------------------------------------
describe('AC-F05 · /consulta — /evaluate + /advisory paralelos, N/100 e FallbackNotice', () => {
  it('dispara /evaluate e /advisory EM PARALELO com o mesmo corpo e X-Correlation-ID', async () => {
    let releaseEvaluate;
    const gate = new Promise((r) => { releaseEvaluate = r; });
    mockApi.on('/api/v1/evaluate', async (req, fallback) => { await gate; return fallback(); });

    const { user } = await renderAt('/consulta');
    await fillAndSubmitConsulta(user);

    // /advisory tem de partir enquanto /evaluate ainda está pendente.
    await waitFor(() => expect(mockApi.callsTo('/api/v1/advisory', 'POST')).toHaveLength(1));
    expect(mockApi.callsTo('/api/v1/evaluate', 'POST')).toHaveLength(1);
    releaseEvaluate();

    const ev = mockApi.callsTo('/api/v1/evaluate', 'POST')[0];
    const adv = mockApi.callsTo('/api/v1/advisory', 'POST')[0];
    expect(ev.body).toEqual({ provincia: 'Huambo', municipio: 'Caála', cultura: 'Milho', data_consulta: '2026-11-15', lang: 'pt' });
    expect(adv.body).toEqual(ev.body);
    expect(ev.correlationId).toBeTruthy();
    expect(adv.correlationId).toBeTruthy();
    expect(ev.headers['content-type']).toMatch(/application\/json/);

    await waitFor(() => expect(visibleText()).toMatch(/82\s*\/\s*100/));
  });

  it('mostra estado semântico, score em N/100 (nunca %) e métricas', async () => {
    const { user } = await renderAt('/consulta');
    await submitDefault(user);
    const main = screen.getByRole('main');
    const text = visibleText(main);
    expect(text).toMatch(/favor[áa]vel/i);
    expect(text).toMatch(/82\s*\/\s*100/);
    expect(text).not.toMatch(/82\s*%/);
    expect(text).toMatch(/25[.,]6\s*mm/);
    expect(text).toMatch(/51[.,]2\s*mm/);
    expect(text).not.toMatch(/FAVORAVEL/); // código interno não exposto cru
  });

  it.each([
    ['DESFAVORAVEL', /desfavor[áa]vel/i, 12],
    ['AGUARDAR', /aguardar/i, 57],
  ])('estado %s → rótulo legível e score N/100', async (status, label, score) => {
    const patch = (fallback) => { const r = fallback(); r.body.status = status; r.body.score_confianca = score; return r; };
    mockApi.on('/api/v1/evaluate', (req, fb) => patch(fb));
    mockApi.on('/api/v1/advisory', (req, fb) => patch(fb));
    const { user } = await renderAt('/consulta');
    await fillAndSubmitConsulta(user, { data: '2026-07-15' });
    await waitFor(() => {
      const text = visibleText(screen.getByRole('main'));
      expect(text).toMatch(label);
      expect(text).toMatch(new RegExp(`${score}\\s*/\\s*100`));
      expect(text).not.toMatch(new RegExp(`${score}\\s*%`));
    });
  });

  it('FallbackNotice aparece quando is_fallback_weather=true', async () => {
    mockApi.on('/api/v1/advisory', (req, fb) => { const r = fb(); r.body.fonte_sintese = 'gemini'; return r; });
    const { user } = await renderAt('/consulta');
    await submitDefault(user);
    await waitFor(() => expect(findFallbackNotice()).toBeTruthy());
  });

  it('FallbackNotice aparece quando fonte_sintese="local" (mesmo com clima em tempo real)', async () => {
    const live = (req, fb) => { const r = fb(); r.body.is_fallback_weather = false; return r; };
    mockApi.on('/api/v1/evaluate', live);
    mockApi.on('/api/v1/advisory', live);
    const { user } = await renderAt('/consulta');
    await submitDefault(user);
    await waitFor(() => expect(findFallbackNotice()).toBeTruthy());
  });

  it('sem FallbackNotice quando clima real e síntese remota', async () => {
    const live = (req, fb) => {
      const r = fb();
      r.body.is_fallback_weather = false;
      if ('fonte_sintese' in r.body) r.body.fonte_sintese = 'gemini';
      return r;
    };
    mockApi.on('/api/v1/evaluate', live);
    mockApi.on('/api/v1/advisory', live);
    const { user } = await renderAt('/consulta');
    await submitDefault(user);
    expect(findFallbackNotice()).toBeFalsy();
  });

  it('o FallbackNotice é anunciado via aria-live', async () => {
    const { user } = await renderAt('/consulta');
    await submitDefault(user);
    const notice = await waitFor(() => { const n = findFallbackNotice(); expect(n).toBeTruthy(); return n; });
    const live = notice.closest('[aria-live], [role="status"], [role="alert"]');
    expect(live).not.toBeNull();
  });

  it('formulário validado: sem município não submete e assinala o erro', async () => {
    const { user } = await renderAt('/consulta');
    await chooseOption(user, LABELS.provincia, 'Huambo');
    await chooseOption(user, LABELS.cultura, 'Milho');
    await setDate(LABELS.data, '2026-11-15');
    const muni = await findControl(LABELS.municipio);
    if (muni.tagName === 'SELECT' && muni.value !== '') {
      // Se o município vier pré-selecionado, a validação aplica-se à data em falta.
      await setDate(LABELS.data, '');
    }
    await user.click(within(screen.getByRole('main')).getByRole('button', { name: /consultar|avaliar|analisar|evaluate|check|submit/i }));
    await new Promise((r) => setTimeout(r, 30));
    expect(mockApi.callsTo('/api/v1/evaluate')).toHaveLength(0);
    expect(mockApi.callsTo('/api/v1/advisory')).toHaveLength(0);
    expect(screen.getByRole('main').querySelector('[aria-invalid="true"]')).not.toBeNull();
  });

  it('resultado sem jargão proibido nem 100%', async () => {
    const { user } = await renderAt('/consulta');
    await submitDefault(user);
    const text = visibleText();
    FORBIDDEN_JARGON.forEach((re) => expect(text).not.toMatch(re));
  });
});

// ---------------------------------------------------------------------------
// AC-F06 — Áudio
// ---------------------------------------------------------------------------
describe('AC-F06 · Áudio /audio-summary + Web Speech + fallback', () => {
  it('Áudio chama /audio-summary com o mesmo corpo e fala em pt-PT/pt-*', async () => {
    const { user } = await renderAt('/consulta');
    await submitDefault(user);
    await user.click(screen.getByRole('button', { name: AUDIO_RE }));

    await waitFor(() => expect(mockApi.callsTo('/api/v1/audio-summary', 'POST')).toHaveLength(1));
    const req = mockApi.callsTo('/api/v1/audio-summary', 'POST')[0];
    expect(req.body).toMatchObject({ provincia: 'Huambo', municipio: 'Caála', cultura: 'Milho', data_consulta: '2026-11-15', lang: 'pt' });
    expect(req.correlationId).toBeTruthy();

    await waitFor(() => expect(window.speechSynthesis.speak).toHaveBeenCalledTimes(1));
    const utterance = window.speechSynthesis.speak.mock.calls[0][0];
    expect(utterance.text).toContain('48 por cento');
    expect(utterance.lang).toMatch(/^pt/i);
  });

  it('em EN a locução usa lang en-* e o pedido envia lang=en', async () => {
    const { user } = await renderAt('/consulta');
    const { switchLanguage } = await import('./helpers.js');
    await switchLanguage(user, 'en');
    await submitDefault(user);
    await user.click(screen.getByRole('button', { name: AUDIO_RE }));
    await waitFor(() => expect(window.speechSynthesis.speak).toHaveBeenCalled());
    expect(mockApi.callsTo('/api/v1/audio-summary').at(-1).body.lang).toBe('en');
    expect(window.speechSynthesis.speak.mock.calls.at(-1)[0].lang).toMatch(/^en/i);
  });

  it('controlo Parar cancela a locução', async () => {
    const { user } = await renderAt('/consulta');
    await submitDefault(user);
    await user.click(screen.getByRole('button', { name: AUDIO_RE }));
    await waitFor(() => expect(window.speechSynthesis.speak).toHaveBeenCalled());
    const stop = await screen.findByRole('button', { name: STOP_RE });
    await user.click(stop);
    expect(window.speechSynthesis.cancel).toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('button', { name: STOP_RE })).toBeNull());
  });

  it('o texto do resumo (transcrição) é exibido limpo, sem Markdown', async () => {
    mockApi.on('/api/v1/audio-summary', (req, fb) => {
      const r = fb();
      r.body.resumo_audio = '**Atenção** ### Condições favoráveis para `milho`. Humidade do solo em 48 por cento.';
      return r;
    });
    const { user } = await renderAt('/consulta');
    await submitDefault(user);
    await user.click(screen.getByRole('button', { name: AUDIO_RE }));
    const transcript = await screen.findByText(/Humidade do solo em 48 por cento/);
    const text = transcript.closest('p, div, section, figure, blockquote')?.textContent ?? transcript.textContent;
    expect(text).not.toMatch(/\*\*|###|`/);
  });

  it('browser sem voz → sem erro, mostra a transcrição e aviso de que a voz não está disponível', async () => {
    disableSpeech();
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { user } = await renderAt('/consulta');
    await submitDefault(user);
    await user.click(screen.getByRole('button', { name: AUDIO_RE }));
    await waitFor(() => expect(mockApi.callsTo('/api/v1/audio-summary', 'POST')).toHaveLength(1));
    expect(await screen.findByText(/Humidade do solo em 48 por cento/)).toBeInTheDocument();
    await waitFor(() => expect(visibleText()).toMatch(/voz n[ãa]o (est[áa] )?dispon[íi]vel|n[ãa]o suporta|not supported|voice (is )?not available/i));
    const unexpected = errors.mock.calls.filter((args) => !String(args[0]).includes('act('));
    expect(unexpected).toHaveLength(0);
    errors.mockRestore();
  });

  it('falha de /audio-summary → alerta recuperável, sem quebrar o resultado', async () => {
    mockApi.on('/api/v1/audio-summary', () => mockApi.problem(429, 'Demasiados pedidos.', { headers: { 'Retry-After': '30' }, instance: '/api/v1/audio-summary' }));
    const { user } = await renderAt('/consulta');
    await submitDefault(user);
    await user.click(screen.getByRole('button', { name: AUDIO_RE }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/30/);
    expect(visibleText()).toMatch(/82\s*\/\s*100/);
  });
});

// ---------------------------------------------------------------------------
// AC-F07 — Relatório
// ---------------------------------------------------------------------------
describe('AC-F07 · Relatório imprimível/partilhável', () => {
  it('copia (ou imprime) um resumo com veredicto, N/100, local, cultura, data e recomendação', async () => {
    const { user } = await renderAt('/consulta');
    await submitDefault(user);
    await user.click(screen.getByRole('button', { name: REPORT_RE }));

    // Pode abrir pré-visualização com acção de copiar/imprimir.
    const copyBtn = screen.queryAllByRole('button', { name: /copiar|copy/i })[0];
    if (copyBtn) await user.click(copyBtn);

    await waitFor(() => {
      const copied = navigator.clipboard.writeText.mock.calls.length > 0;
      const printed = window.print.mock.calls.length > 0;
      expect(copied || printed).toBe(true);
    });

    const report = navigator.clipboard.writeText.mock.calls.length > 0
      ? navigator.clipboard.writeText.mock.calls.at(-1)[0]
      : visibleText(screen.getByRole('main'));

    expect(report).toMatch(/favor[áa]vel/i);
    expect(report).toMatch(/82\s*\/\s*100/);
    expect(report).not.toMatch(/82\s*%/);
    expect(report).toMatch(/Huambo/);
    expect(report).toMatch(/Ca[áa]la/);
    expect(report).toMatch(/Milho/);
    expect(report).toMatch(/2026-11-15|15\/11\/2026|15 de novembro de 2026/i);
    expect(report).toMatch(/Semeie nos próximos dias/);
    FORBIDDEN_JARGON.forEach((re) => expect(report).not.toMatch(re));
  });

  it('o relatório é texto limpo (sem tags HTML nem Markdown)', async () => {
    const { user } = await renderAt('/consulta');
    await submitDefault(user);
    await user.click(screen.getByRole('button', { name: REPORT_RE }));
    const copyBtn = screen.queryAllByRole('button', { name: /copiar|copy/i })[0];
    if (copyBtn) await user.click(copyBtn);
    await waitFor(() => expect(navigator.clipboard.writeText).toHaveBeenCalled());
    const report = navigator.clipboard.writeText.mock.calls.at(-1)[0];
    expect(report).not.toMatch(/<[a-z/][^>]*>/i);
    expect(report).not.toMatch(/\*\*|###/);
  });

  it('confirmação de cópia anunciada na página', async () => {
    const { user } = await renderAt('/consulta');
    await submitDefault(user);
    await user.click(screen.getByRole('button', { name: REPORT_RE }));
    const copyBtn = screen.queryAllByRole('button', { name: /copiar|copy/i })[0];
    if (copyBtn) await user.click(copyBtn);
    await waitFor(() => expect(visibleText()).toMatch(/copiad|copied/i));
  });
});

// ---------------------------------------------------------------------------
// AC-F10 — Anti-XSS & Metadados
// ---------------------------------------------------------------------------
describe('AC-F10 · Anti-XSS', () => {
  const PAYLOAD = '<script>alert(1)</script>';
  const IMG_PAYLOAD = '<img src=x onerror="window.__xss=1">';

  it('<script>alert(1)</script> em recomendacao_extensao aparece só como texto', async () => {
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
    mockApi.on('/api/v1/advisory', (req, fb) => { const r = fb(); r.body.recomendacao_extensao = `${PAYLOAD} Semeie com cuidado.`; return r; });
    const { user } = await renderAt('/consulta');
    await submitDefault(user);

    await waitFor(() => expect(screen.getByRole('main').textContent).toContain(PAYLOAD));
    expect(screen.getByRole('main').querySelector('script')).toBeNull();
    expect(alertSpy).not.toHaveBeenCalled();
    alertSpy.mockRestore();
  });

  it('HTML com handlers (onerror) nunca é interpretado', async () => {
    mockApi.on('/api/v1/advisory', (req, fb) => { const r = fb(); r.body.recomendacao_extensao = IMG_PAYLOAD; return r; });
    mockApi.on('/api/v1/evaluate', (req, fb) => { const r = fb(); r.body.justificacoes_tecnicas = [IMG_PAYLOAD]; return r; });
    const { user } = await renderAt('/consulta');
    await submitDefault(user);
    await waitFor(() => expect(screen.getByRole('main').textContent).toContain('onerror'));
    expect(screen.getByRole('main').querySelector('img[src="x"], [onerror]')).toBeNull();
    expect(window.__xss).toBeUndefined();
  });

  it('detail malicioso de ProblemDetails é renderizado como texto', async () => {
    mockApi.on('/api/v1/evaluate', () => mockApi.problem(422, IMG_PAYLOAD));
    mockApi.on('/api/v1/advisory', () => mockApi.problem(422, IMG_PAYLOAD));
    const { user } = await renderAt('/consulta');
    await fillAndSubmitConsulta(user);
    const alert = await screen.findByRole('alert');
    await waitFor(() => expect(alert.textContent).toContain('onerror'));
    expect(alert.querySelector('img, [onerror]')).toBeNull();
  });

  it('o código fonte não usa dangerouslySetInnerHTML nem innerHTML', () => {
    const srcFiles = import.meta.glob('../src/**/*.{js,jsx,ts,tsx}', { query: '?raw', import: 'default', eager: true });
    const entries = Object.entries(srcFiles);
    expect(entries.length, 'frontend/src sem ficheiros').toBeGreaterThan(0);
    entries.forEach(([path, code]) => {
      expect(code, path).not.toMatch(/dangerouslySetInnerHTML/);
      expect(code, path).not.toMatch(/\.innerHTML\s*=|insertAdjacentHTML|document\.write\(/);
      expect(code, path).not.toMatch(/\beval\s*\(|new Function\s*\(/);
    });
  });
});

describe('AC-F10 · Metadados HTML (favicon + Open Graph) e zero segredos', () => {
  const indexPath = resolve(FRONTEND_ROOT, 'index.html');

  it('index.html declara lang, favicon, og:title, og:description e og:image', () => {
    expect(existsSync(indexPath), 'frontend/index.html em falta').toBe(true);
    const doc = new DOMParser().parseFromString(readFileSync(indexPath, 'utf8'), 'text/html');
    expect(doc.documentElement.getAttribute('lang')).toMatch(/^pt/);
    expect(doc.querySelector('link[rel~="icon"]')?.getAttribute('href')).toBeTruthy();
    ['og:title', 'og:description', 'og:image'].forEach((p) => {
      const content = doc.querySelector(`meta[property="${p}"]`)?.getAttribute('content');
      expect(content, p).toBeTruthy();
    });
    expect(doc.querySelector('meta[name="viewport"]')?.getAttribute('content')).toMatch(/width=device-width/);
  });

  it('o favicon referenciado existe em public/', () => {
    const doc = new DOMParser().parseFromString(readFileSync(indexPath, 'utf8'), 'text/html');
    const href = doc.querySelector('link[rel~="icon"]').getAttribute('href').replace(/^\//, '');
    expect(existsSync(resolve(FRONTEND_ROOT, 'public', href))).toBe(true);
  });

  it('o cliente só lê VITE_API_BASE_URL (nenhuma outra variável/segredo)', () => {
    const srcFiles = import.meta.glob('../src/**/*.{js,jsx,ts,tsx}', { query: '?raw', import: 'default', eager: true });
    const entries = Object.entries(srcFiles);
    expect(entries.length, 'frontend/src sem ficheiros (teste não pode passar em vácuo)').toBeGreaterThan(0);
    expect(entries.some(([, code]) => /VITE_API_BASE_URL/.test(code)), 'base URL da API deve vir de VITE_API_BASE_URL').toBe(true);
    entries.forEach(([path, code]) => {
      const vars = [...code.matchAll(/import\.meta\.env\.([A-Z0-9_]+)/g)].map((m) => m[1]);
      vars.forEach((v) => expect(['VITE_API_BASE_URL', 'DEV', 'PROD', 'MODE', 'BASE_URL', 'SSR'], `${path}: ${v}`).toContain(v));
      expect(code, path).not.toMatch(/AIza[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9]{20,}/);
    });
  });
});
