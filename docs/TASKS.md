# TASKS.md — Tarefas Atómicas Monorepo (Onda 1 Backend → Onda 2 Frontend)

> Cada tarefa é executada numa branch isolada (`feat/T-0X`), sem modificar `backend/tests/` nem `frontend/tests/`, com `git diff` legível em até **3 minutos**.

--

# PREFLIGHT — AMBIENTE DO PC DO CONCURSO

## `T-00` — Verificação de Ambiente & Adaptação de Dependências (`ENV_STATUS.txt`)
- **Branch:** `feat/T-00`
- **Ficheiro permitido:** `ENV_STATUS.txt` (máx. 6 linhas, raiz do monorepo).
- **Ações (1 única verificação, sem loops):**
  1. Verificar versões reais de `python`, `pip`, `node`, `npm`, `git` e se `fastapi`, `uvicorn`, `pydantic`, `requests`, `pytest`, `httpx` existem.
  2. Se faltarem pacotes Python e houver acesso à rede, criar `backend/.venv` e instalar apenas as dependências listadas (máx. 1 tentativa).
  3. Se Python `< 3.11` ou Node `< 22`, **não reinstalar o runtime** — registar `PY_COMPAT` / `NODE_COMPAT` em `ENV_STATUS.txt` para as tasks `T-01..T-08` adaptarem sintaxe/versões automaticamente.
  4. Se não houver rede ou permissão de instalação, registar o bloqueio exato em `ENV_STATUS.txt` e parar imediatamente sem retries.
- **Proibido:** tocar em `src/`, `tests/` ou abrir `backend/data/*.json` / `frontend/src/data/geo/*.json`.

---

# ONDA 1 — BACKEND (`backend/`)

## Pré-requisito Onda 1 (Portão Humano 2A — Fase RED Backend)
- **Sessão 2A (QA Adversarial Backend):** Ler apenas `docs/CONSTITUTION.md` e `docs/SPEC.md` (Parte I) e criar `backend/tests/` (`pytest` + `TestClient`) cobrindo `AC-B01..AC-B10`. Confirmar `pytest` em **RED** antes de iniciar `T-01`.

## `T-01` — Backend: Domínio Imutável, Baseline Offline e Motor Determinístico
- **Branch:** `feat/T-01` · **Critérios Alvo:** `AC-B01`, `AC-B02`, `AC-B05`
- **Ficheiros permitidos:**
  - `backend/requirements.txt`
  - `backend/src/__init__.py`, `backend/src/domain/__init__.py`, `backend/src/domain/catalog.py`, `backend/src/domain/models.py`
  - `backend/src/infrastructure/__init__.py`, `backend/src/infrastructure/baseline_store.py`
  - `backend/src/services/__init__.py`, `backend/src/services/decision_service.py`
- **Proibido:** tocar em `backend/tests/`, `frontend/` ou adicionar rotas HTTP nesta tarefa.

## `T-02` — Backend: Camada HTTP Magra, RFC 9457, Segurança, Rate Limiter e Logs
- **Branch:** `feat/T-02` · **Critérios Alvo:** `AC-B01`, `AC-B03`, `AC-B04`, `AC-B08`, `AC-B09`
- **Ficheiros permitidos:**
  - `backend/src/infrastructure/logging_utils.py`, `backend/src/infrastructure/rate_limiter.py`
  - `backend/src/api/__init__.py`, `backend/src/api/errors.py`, `backend/src/api/middleware.py`, `backend/src/api/routes.py`
  - `backend/src/main.py`
- **Proibido:** colocar lógica agronómica em `routes.py` ou tocar em `backend/tests/` ou `frontend/`.

## `T-03` — Backend: Weather Service, Plano Cognitivo, Áudio Cache e Explorer
- **Branch:** `feat/T-03` · **Critérios Alvo:** `AC-B02`, `AC-B06`, `AC-B07`, `AC-B10`
- **Ficheiros permitidos:**
  - `backend/src/services/weather_service.py`, `backend/src/services/advisory_service.py`, `backend/src/services/explorer_service.py`
  - `backend/src/api/routes.py` (ligar delegação fina para `/advisory`, `/audio-summary`, `/map-overview`, `/optimal-planting`)
- **Critério de Saída Onda 1:** `cd backend && pytest -q` **100% GREEN** antes de iniciar a Onda 2.

---

# ONDA 2 — FRONTEND (`frontend/`)

## Pré-requisito Onda 2 (Portão Humano 2B — Fase RED Frontend)
- **Sessão 2B (QA Adversarial Frontend):** Ler apenas `docs/CONSTITUTION.md` e `docs/SPEC.md` (Parte II + contratos Parte I) e criar `frontend/tests/` (Vitest + Testing Library) cobrindo `AC-F01..AC-F10`. Confirmar estado **RED** antes de iniciar `T-04`.

## `T-04` — Frontend: Base SPA, Design System, i18n, Cliente RFC 9457 e Satélite SMAP
- **Branch:** `feat/T-04` · **Critérios Alvo:** `AC-F03` (decoder SMAP), `AC-F08` (`ProblemDetails`/`X-Correlation-ID`), `AC-F09` (i18n), `AC-F10` (favicon/OG + anti-XSS)
- **Ficheiros permitidos:**
  - `frontend/package.json`, `frontend/vite.config.js`, `frontend/index.html`, `frontend/public/favicon.svg`
  - `frontend/src/styles/index.css`, `frontend/src/config/env.js`, `frontend/src/config/catalogFallback.js`
  - `frontend/src/i18n/translations.js`, `frontend/src/i18n/I18nContext.jsx`, `frontend/src/contexts/ExplorerSelectionContext.jsx`
  - `frontend/src/services/api.js`, `frontend/src/utils/satelliteImagery.js`, `frontend/src/utils/formatters.js`, `frontend/src/utils/report.js`
- **Proibido:** tocar em `backend/` ou `frontend/tests/`.

## `T-05` — Frontend: Layout, Navegação SPA, Home Editorial, Radar NASA & Modal Vídeo
- **Branch:** `feat/T-05` · **Critérios Alvo:** `AC-F01`, `AC-F09`
- **Ficheiros permitidos:**
  - `frontend/src/main.jsx`, `frontend/src/App.jsx`
  - `frontend/src/components/layout/Header.jsx`, `frontend/src/components/layout/Footer.jsx`
  - `frontend/src/components/home/HeroLiveRadar.jsx`, `frontend/src/components/home/HeroVideoModal.jsx`
  - `frontend/src/pages/HomePage.jsx`, `frontend/src/pages/NotFoundPage.jsx`
- **Proibido:** tocar em `backend/` ou `frontend/tests/` ou duplicar botão de consulta no header.

## `T-06` — Frontend: Mapa Interactivo (33 Municípios + Sentinel-2/SMAP) & Ciclo (52 Semanas)
- **Branch:** `feat/T-06` · **Critérios Alvo:** `AC-F02`, `AC-F03`, `AC-F04`
- **Ficheiros permitidos:**
  - `frontend/src/components/explorer/AngolaMapSvg.jsx`, `frontend/src/components/explorer/SatelliteInspectorModal.jsx`, `frontend/src/components/explorer/AgroCycleRing.jsx`
  - `frontend/src/pages/MapExplorerPage.jsx`, `frontend/src/pages/CycleExplorerPage.jsx`, `frontend/src/App.jsx`
- **Proibido:** libs externas de mapas/gráficos, múltiplos botões de satélite, tocar em `backend/` ou `frontend/tests/`.

## `T-07` — Frontend: Consulta Agrícola, Áudio Web Speech API & Relatório
- **Branch:** `feat/T-07` · **Critérios Alvo:** `AC-F05`, `AC-F06`, `AC-F07`, `AC-F08`, `AC-F10`
- **Ficheiros permitidos:**
  - `frontend/src/components/consultation/VerdictCard.jsx`, `frontend/src/components/consultation/AudioSummaryButton.jsx`, `frontend/src/components/consultation/ReportActions.jsx`
  - `frontend/src/pages/ConsultationPage.jsx`, `frontend/src/App.jsx`
- **Critério de Saída Onda 2:** `cd backend && pytest -q` (GREEN) + `cd frontend && npm run lint && npm test && npm run build` (`< 500 KB` gzip).

---

# FECHO FINAL — DOCUMENTAÇÃO PARA AVALIAÇÃO NO GITHUB

## `T-08` — `README.md` Completo de Avaliação & Guia de Execução Local/Deploy
- **Branch:** `feat/T-08`
- **Ficheiro permitido:** `README.md` (raiz do monorepo).
- **Requisitos obrigatórios do `README.md`:**
  1. Visão geral, problema (ODS 2 — Planalto Central de Angola) e vídeo demo (`https://youtu.be/ZNj6ia1qK0s`).
  2. **Pré-requisitos & Dependências explícitas:** versões exactas (`Python 3.11+`, `pip/venv`, `Node.js 22+`, `npm`, `Git`), tabela completa de todas as dependências de `backend/requirements.txt` e `frontend/package.json` explicando para que serve cada pacote, e matriz de serviços externos opcionais (Open-Meteo, Gemini/OpenAI, Sentinel-2, Esri, NASA GIBS SMAP) + fallback automático.
  3. Quickstart passo-a-passo para **Windows (PowerShell)** e **Linux/Mac** (instalar `backend/requirements.txt` + subir `uvicorn`, instalar `frontend/package.json` + subir `vite`), garantindo execução na 1.ª tentativa.
  4. **Configuração de Variáveis de Ambiente (`backend/.env.example` e `frontend/.env.example`) e Garantia Zero-Falha:** explicar explicitamente que **NENHUMA chave de API é commitada no GitHub** (boas práticas OWASP/CodeFast + prevenção de revogação automática pelo Google), que **100% das funcionalidades funcionam sem erro mesmo sem `GEMINI_API_KEY`** (motor determinístico + baseline NASA 2000–2024 + síntese/áudio local PT/EN), e como o avaliador pode opcionalmente colar uma chave em `backend/.env` (ignorado pelo `.gitignore`) ou testar a versão online (Render/Vercel com chave segura nas env vars).
  5. Tabela de endpoints REST (`/health`, `/api/v1/*`), exemplos de pedido/resposta, smoke-test de 1 linha e comandos `pytest`, `npm test`, `npm run lint`, `npm run build`.
  6. Arquitetura SDD (apontadores para `docs/CONSTITUTION.md`, `docs/SPEC.md`, `docs/PLAN.md`, `docs/TASKS.md`, `docs/AI_AUDIT_LOG.md`) e fontes científicas.
- **Proibido:** tocar em `backend/`, `frontend/`, `tests/` ou incluir qualquer chave real/segredo.
