/**
 * Helpers partilhados pela suíte caixa-preta (sem JSX para funcionar em .js e .jsx).
 *
 * CONTRATO DE ENTRADA DA APP (a cumprir por frontend/src):
 *   - `src/App.jsx` exporta por defeito um componente auto-suficiente: inclui o router
 *     (BrowserRouter ou equivalente baseado em window.location/history) e todos os
 *     providers (ExplorerSelectionContext, i18n). Renderizado com window.location em
 *     `/`, `/mapa`, `/ciclo` ou `/consulta`, mostra o ecrã correspondente.
 *   - O cabeçalho é um landmark `banner` (<header>) com links `Mapa`, `Ciclo`, `Consulta`
 *     (EN: `Map`, `Cycle`, …) e o seletor de idioma (`PT`/`EN`, botões ou select rotulado
 *     "Idioma"/"Language").
 *   - Os seletores de formulário estão associados a <label> acessíveis:
 *     Província/Province, Município/Municipality, Cultura/Crop, Data/Date.
 */
import { createElement } from 'react';
import { render, screen, within, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

export const LABELS = {
  provincia: /prov[íi]ncia|province/i,
  municipio: /munic[íi]pio|municipality/i,
  cultura: /cultura|crop/i,
  data: /^\s*(data|date)\b/i,
};

// Glob lazy: se src/App.* ainda não existir (fase RED) o teste falha com mensagem clara
// em vez de rebentar a recolha de todo o ficheiro com "Failed to resolve import".
const appModules = import.meta.glob('../src/App.{jsx,tsx,js,ts}');

export async function loadApp() {
  const entry = Object.keys(appModules).sort()[0];
  if (!entry) throw new Error('RED: frontend/src/App.jsx não existe (contrato: export default App auto-suficiente).');
  const mod = await appModules[entry]();
  if (typeof mod.default !== 'function') throw new Error('RED: src/App deve exportar por defeito um componente React.');
  return mod.default;
}

export async function renderAt(path = '/') {
  window.history.pushState({}, '', path);
  const App = await loadApp();
  const user = userEvent.setup();
  const utils = render(createElement(App));
  return { user, ...utils };
}

/** Devolve o controlo de formulário (select/input/combobox) associado a uma label. */
export async function findControl(labelRe) {
  const all = await screen.findAllByLabelText(labelRe);
  const control = all.find((el) => ['SELECT', 'INPUT', 'TEXTAREA'].includes(el.tagName) || el.getAttribute('role') === 'combobox');
  if (!control) throw new Error(`Nenhum controlo de formulário com label ${labelRe}`);
  return control;
}

/** Seleciona uma opção pelo texto visível, aguardando que o catálogo carregue. */
export async function chooseOption(user, labelRe, optionText) {
  const control = await findControl(labelRe);
  if (control.tagName === 'SELECT') {
    await waitFor(() => {
      const found = Array.from(control.options).some((o) => o.textContent.trim() === optionText || o.value === optionText);
      if (!found) throw new Error(`Opção "${optionText}" ainda não disponível em ${labelRe}`);
    });
    await user.selectOptions(control, optionText);
  } else {
    await user.clear(control);
    await user.type(control, optionText);
    const opt = await screen.findByRole('option', { name: optionText });
    await user.click(opt);
  }
  return control;
}

export async function setDate(labelRe, isoDate) {
  const input = await findControl(labelRe);
  fireEvent.change(input, { target: { value: isoDate } });
  return input;
}

/** Opções reais (valor não vazio) de um <select>. */
export function realOptions(select) {
  return Array.from(select.options).filter((o) => o.value !== '' && !o.disabled);
}

export function header() {
  return screen.getByRole('banner');
}

export async function navigateTo(user, nameRe) {
  const link = within(header()).getAllByRole('link', { name: nameRe })[0];
  await user.click(link);
}

/** Troca de idioma via botão (`EN`/`PT`) ou select rotulado Idioma/Language. */
export async function switchLanguage(user, lang) {
  const scope = within(header());
  const target = lang.toUpperCase();
  const buttons = scope.queryAllByRole('button', { name: new RegExp(`^\\s*${target}\\s*$`, 'i') });
  if (buttons.length > 0) {
    await user.click(buttons[0]);
    return;
  }
  const select = scope.getByLabelText(/idioma|language|lang/i);
  await user.selectOptions(select, Array.from(select.options).find((o) => o.value.toLowerCase().startsWith(lang) || o.textContent.trim().toUpperCase() === target));
}

export const SUBMIT_RE = /consultar|avaliar|analisar|evaluate|check|analy[sz]e|submit/i;

export async function fillAndSubmitConsulta(user, {
  provincia = 'Huambo', municipio = 'Caála', cultura = 'Milho', data = '2026-11-15',
} = {}) {
  await chooseOption(user, LABELS.provincia, provincia);
  await chooseOption(user, LABELS.municipio, municipio);
  await chooseOption(user, LABELS.cultura, cultura);
  await setDate(LABELS.data, data);
  const submit = within(screen.getByRole('main')).getByRole('button', { name: SUBMIT_RE });
  await user.click(submit);
}

/** Texto visível (sem <script>/<style>) de um elemento. */
export function visibleText(el = document.body) {
  const clone = el.cloneNode(true);
  clone.querySelectorAll('script, style, noscript').forEach((n) => n.remove());
  return clone.textContent.replace(/\s+/g, ' ');
}

export const FORBIDDEN_JARGON = [
  /Mann-Kendall/i, /SARIMA/i, /p-valor/i, /\bP25\b/, /\bP50\b/, /GWETROOT/i, /GWETTOP/i,
  /NASA POWER/i, /Open-Meteo/i, /\bAPI\b/, /\birm[ãa]o\b/i, /\bamigo\b/i, /100\s*%/,
];

export { screen, within, waitFor, fireEvent };
