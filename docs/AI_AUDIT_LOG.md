# AI_AUDIT_LOG.md — Registo de Auditoria Humana Monorepo (CodeFast Africell)

> Registe cada decisão nos portões humanos, diffs revistos, resultados de testes e tamanho do bundle gzip.

## Registo Cronológico (Onda 1 Backend → Onda 2 Frontend)

| Data/Hora | Onda / Tarefa | Papel | Decisão / Revisão Humana | Testes / Build | Branch |
| :--- | :--- | :--- | :--- | :--- | :--- |
| _YYYY-MM-DD HH:MM_ | Portão 1 (`SPEC/PLAN`) | Analista | Aprovadas 3 decisões de borda + monorepo `backend/` + `frontend/` | — | `main` |
| _YYYY-MM-DD HH:MM_ | Preflight · `T-00` | Dev | Versões reais Python/Node/Git verificadas em `ENV_STATUS.txt` | — | `feat/T-00` |
| _YYYY-MM-DD HH:MM_ | Portão 2A (`backend/tests/`) | QA Backend | Cobertura `AC-B01..AC-B10` verificada em **RED** | `pytest` RED | `feat/tests-backend-red` |
| _YYYY-MM-DD HH:MM_ | Onda 1 · `T-01` | Dev Backend | Diff revisto (<3 min); `backend/tests/` intocado | parcial | `feat/T-01` |
| _YYYY-MM-DD HH:MM_ | Onda 1 · `T-02` | Dev Backend | Diff revisto; RFC 9457 + rate limit + máscara logs OK | parcial | `feat/T-02` |
| _YYYY-MM-DD HH:MM_ | Onda 1 · `T-03` | Dev Backend | Diff revisto; Onda 1 Backend **100% concluída** | `pytest` GREEN | `feat/T-03` |
| _YYYY-MM-DD HH:MM_ | Portão 2B (`frontend/tests/`) | QA Frontend | Cobertura `AC-F01..AC-F10` verificada em **RED** | `vitest` RED | `feat/tests-frontend-red` |
| _YYYY-MM-DD HH:MM_ | Onda 2 · `T-04` | Dev Frontend | Diff revisto; `frontend/tests/` intocado; SMAP + RFC 9457 OK | parcial | `feat/T-04` |
| _YYYY-MM-DD HH:MM_ | Onda 2 · `T-05` | Dev Frontend | Diff revisto; Home, Radar real, Modal Vídeo, Header limpo OK | parcial | `feat/T-05` |
| _YYYY-MM-DD HH:MM_ | Onda 2 · `T-06` | Dev Frontend | Diff revisto; Mapa 33 munis, botão único satélite/SMAP, Ciclo 52s | parcial | `feat/T-06` |
| _YYYY-MM-DD HH:MM_ | Onda 2 · `T-07` | Dev Frontend | Diff revisto; Onda 2 Frontend **100% concluída** | `lint+test+build <500KB` | `feat/T-07` |
| _YYYY-MM-DD HH:MM_ | Fecho · `T-08` | Dev Docs | `README.md` validado (Quickstart Win/Linux, `.env.example`, zero segredos) | — | `feat/T-08` |

### Portão 2B — QA Frontend (RED) · `feat/tests-frontend-red`
- **Ficheiros:** `frontend/tests/setup.js` (jest-dom, mock API RFC 9457 com registo de pedidos, Web Speech, clipboard, print, polyfills jsdom), `frontend/tests/helpers.js` (contrato de entrada `src/App.jsx` + labels acessíveis), `test_api_and_satellite.test.js` (AC-F03, AC-F08), `test_home_and_navigation.test.jsx` (AC-F01, AC-F02, AC-F09), `test_consultation_and_cycle.test.jsx` (AC-F04, AC-F05, AC-F06, AC-F07, AC-F10).
- **Isolamento:** `frontend/src/`, `frontend/src/data/geo/*.json` e `backend/` não foram lidos nem alterados. Fontes: apenas `CONSTITUTION.md` + `SPEC.md`.
- **Resultado RED:** `vitest` → **70 testes, 70 falham** (59 por `src/App.jsx` inexistente; restantes por decoder SMAP, `index.html`, favicon e `src/` em falta). Zero erros de sintaxe/recolha nos testes.
- **Contratos impostos ao Dev (T-04..T-07):** `export default App` auto-suficiente (router + providers); exports `decodeSmapRgb` + `SMAP_COLORMAP` (`{value, unit:'m³/m³', classKey}` / `null` se alpha 0); `vitest` com `environment: 'jsdom'` e `setupFiles: ['./tests/setup.js']`; devDeps `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `@vitejs/plugin-react`.
- **Pendente (fora do âmbito jsdom):** orçamento `< 500 KB` gzip, contraste WCAG e overflow a `375px` verificam-se no `T-07` (build + browser).

### Onda 2 · `T-04` — Dev Frontend · `feat/T-04`
- **Entregue:** `package.json` (React 19, Vite 8, Tailwind v4, ESLint 10, Vitest), `vite.config.js` (jsdom + `tests/setup.js`), `eslint.config.js` (bloqueia `dangerouslySetInnerHTML`/`innerHTML`), `index.html` (favicon + OG/Twitter), `public/favicon.svg`, tokens Dark Technology + `@media print`, `env.js`, `catalogFallback.js` (3/33/5 + baseline Nov), i18n PT/EN, `ExplorerSelectionContext`, `api.js` (`X-Correlation-ID`, timeout 15s, cache catálogos 60s, `ApiProblemError` 422/429 `Retry-After`/rede), decoder SMAP L4 (7 stops → `m³/m³`, `null` sem dado), formatadores `N/100` + texto seguro, relatório copiar/imprimir.
- **Não verificado nesta tarefa:** testes, lint e build não foram corridos (instrução do engenheiro: Dev não corre testes); `vite build` depende de `src/main.jsx` (T-05).

## Correções Cirúrgicas
- *(Registar sempre que usar `[CORREÇÃO T-XX | Ref: AC-YY]`.)*
