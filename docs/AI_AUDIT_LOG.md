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

### Portão 2A — QA Backend (RED) · `feat/tests-backend-red`
- **Ficheiros:** `backend/tests/conftest.py` (app nova por teste via `create_app()` → rate limiter limpo; modo offline: chaves LLM removidas, `OFFLINE_MODE=true`, sockets externos bloqueados; IP de cliente por `TestClient(client=...)`), `test_contracts_and_security.py` (AC-B01, AC-B03, AC-B04, AC-B08, AC-B09), `test_deterministic_engine.py` (AC-B02, AC-B05, AC-B10), `test_cognitive_and_concurrency.py` (AC-B06, AC-B07).
- **Isolamento:** escritos só a partir de `CONSTITUTION.md` + `SPEC.md` Parte I; `backend/src/`, `backend/data/*.json` e `frontend/` não foram lidos nem alterados.
- **Resultado RED:** `pytest` → **117 testes: 60 falham, 57 passam**. As 60 falhas são `404` em `/advisory`, `/audio-summary`, `/map-overview` e `/optimal-planting` (T-03). Os 57 que passam cobrem o que T-01/T-02 já implementaram fora da ordem SDD (health, 422 RFC 9457, paginação, sazonalidade, 413, correlation-id, máscara de logs).
- **Nota de captura de logs:** `captured_logs` ignora os loggers do lado cliente (`httpx`/`httpcore`), que registam o URL enviado pelo próprio teste; só os logs do servidor são auditados para IPs/segredos.
- **Contratos impostos ao Dev (T-03):** limite IA = 20 pedidos/60s por IP (21.º → `429` + `Retry-After` + `X-RateLimit-Limit: 20`, outro IP livre); `OFFLINE_MODE=true` força `fonte_sintese="local"` mesmo com chave; `cache_key` = `huambo|caala|milho|2026-11-15|pt`; `optimal-planting` com `ciclo_anual_52s` (52), `ciclo_mensal_12m` (12), `risco_falsa_partida` Huíla `38` / `9 de 24` / IC90 `21–57`; `map-overview` expõe `status` por província e por município.

### Portão 2B — QA Frontend (RED) · `feat/tests-frontend-red`
- **Ficheiros:** `frontend/tests/setup.js` (jest-dom, mock API RFC 9457 com registo de pedidos, Web Speech, clipboard, print, polyfills jsdom), `frontend/tests/helpers.js` (contrato de entrada `src/App.jsx` + labels acessíveis), `test_api_and_satellite.test.js` (AC-F03, AC-F08), `test_home_and_navigation.test.jsx` (AC-F01, AC-F02, AC-F09), `test_consultation_and_cycle.test.jsx` (AC-F04, AC-F05, AC-F06, AC-F07, AC-F10).
- **Isolamento:** `frontend/src/`, `frontend/src/data/geo/*.json` e `backend/` não foram lidos nem alterados. Fontes: apenas `CONSTITUTION.md` + `SPEC.md`.
- **Resultado RED:** `vitest` → **70 testes, 70 falham** (59 por `src/App.jsx` inexistente; restantes por decoder SMAP, `index.html`, favicon e `src/` em falta). Zero erros de sintaxe/recolha nos testes.
- **Contratos impostos ao Dev (T-04..T-07):** `export default App` auto-suficiente (router + providers); exports `decodeSmapRgb` + `SMAP_COLORMAP` (`{value, unit:'m³/m³', classKey}` / `null` se alpha 0); `vitest` com `environment: 'jsdom'` e `setupFiles: ['./tests/setup.js']`; devDeps `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, `@vitejs/plugin-react`.
- **Pendente (fora do âmbito jsdom):** orçamento `< 500 KB` gzip, contraste WCAG e overflow a `375px` verificam-se no `T-07` (build + browser).

### Onda 2 · `T-04` — Dev Frontend · `feat/T-04`
- **Entregue:** `package.json` (React 19, Vite 8, Tailwind v4, ESLint 10, Vitest), `vite.config.js` (jsdom + `tests/setup.js`), `eslint.config.js` (bloqueia `dangerouslySetInnerHTML`/`innerHTML`), `index.html` (favicon + OG/Twitter), `public/favicon.svg`, tokens Dark Technology + `@media print`, `env.js`, `catalogFallback.js` (3/33/5 + baseline Nov), i18n PT/EN, `ExplorerSelectionContext`, `api.js` (`X-Correlation-ID`, timeout 15s, cache catálogos 60s, `ApiProblemError` 422/429 `Retry-After`/rede), decoder SMAP L4 (7 stops → `m³/m³`, `null` sem dado), formatadores `N/100` + texto seguro, relatório copiar/imprimir.
- **Não verificado nesta tarefa:** testes, lint e build não foram corridos (instrução do engenheiro: Dev não corre testes); `vite build` depende de `src/main.jsx` (T-05).

### Onda 2 · `T-05` — Dev Frontend · `feat/T-05`
- **Entregue:** `main.jsx`, `App.jsx` (router History API + intercepção de links internos + providers), `Header` (Mapa/Ciclo/Consulta, PT/EN, menu mobile `aria-expanded`, sem botão de consulta duplicado), `Footer`, `HeroLiveRadar` (219.5/152.9/137.6 mm, IC90, épocas), `HeroVideoModal` (`<dialog>` + Escape + devolve foco), `HomePage`, `NotFoundPage`.
- **Verificação (sem testes):** `eslint src --max-warnings=0` OK; `vite build` OK — JS 80.30 KB gzip + CSS 5.40 KB gzip.

### Onda 2 · `T-06` — Dev Frontend · `feat/T-06`
- **Entregue:** `AngolaMapSvg` (SVG nativo; GeoJSON importado em runtime, sem leitura pela IA; 3 províncias + 33 municípios coloridos por estado; navegação por teclado), `SatelliteInspectorModal` (alternância Imagem real Sentinel-2/Esri ↔ SMAP L4 em `<canvas>` com leitura em `m³/m³` ao cursor/toque + legenda Muito Seco→Muito Húmido), `AgroCycleRing` (52 semanas `data-semana` + 12 meses + janela), `MapExplorerPage` (botão único de satélite), `CycleExplorerPage` (janela, risco de falsa partida `probabilidade_pct`/IC90/`frequencia_historica`, AbortController), rotas `/mapa` e `/ciclo`.
- **Verificação (sem testes):** `eslint src --max-warnings=0` OK; `vite build` OK — JS 196.35 KB gzip (GeoJSON incluído) + CSS 5.93 KB gzip, `< 500 KB`.

### Onda 2 · `T-07` — Dev Frontend · `feat/T-07`
- **Entregue:** `VerdictCard` (estado semântico, `N/100` + `role=meter`, métricas, recomendação/justificações só como texto) + `FallbackNotice` (`role=status`, `aria-live`; mostra-se se `is_fallback_weather` ou `fonte_sintese="local"`), `AudioSummaryButton` (`/audio-summary` + Web Speech `pt-PT`/`en-US` + Parar + transcrição limpa + aviso sem voz), `ReportActions` (copiar/imprimir/partilhar com confirmação na página), `ConsultationPage` (validação `aria-invalid`, `/evaluate` + `/advisory` em paralelo, `ProblemAlert` 422/429/rede com Tentar novamente), rota `/consulta`. `eslint.config.js`: `ignoreRestSiblings`.
- **Verificação (sem testes, por instrução do engenheiro):** `npm run lint` OK; `npm run build` OK — JS **199.69 KB gzip** + CSS 6.19 KB gzip (`< 500 KB`). `npm test`, `pytest` e verificação no browser **não corridos**.

## Correções Cirúrgicas
- *(Registar sempre que usar `[CORREÇÃO T-XX | Ref: AC-YY]`.)*
