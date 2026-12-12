# PROMPTS PRONTOS — AgroKairos Monorepo SDD (Opção A: Git 0 Tokens + `/clear`)

> **Repositório oficial do concurso:** `https://github.com/luisandro-bartolomeu/agro-kairos-hackathon.git`
> **Regra de Ouro (Poupança de Tokens):** Os JSONs pré-processados (`backend/data/*.json` e `frontend/src/data/geo/*.json`) **já estão nesta pasta** e a IA **NUNCA** os abre (nem `package-lock.json`). Respostas no chat sempre em **Modo Silencioso (`<= 5 linhas`, sem repetir código nem explicações longas)**. **Tu** corres o bloco Git após cada task e digitas **`/clear`**!

---

## PASSO 0 — Bootstrap Inicial no GitHub (correr no teu terminal ANTES de abrir a IA)
```bash
git init -b main
git remote add origin https://github.com/luisandro-bartolomeu/agro-kairos-hackathon.git
git add .
git commit -m "chore: bootstrap monorepo SDD docs and pre-processed NASA/GeoJSON data"
git push -u origin main
```

---

## FASE 0 — Verificação Rápida (apenas se o concurso adicionar requisitos extras)
```text
Atua estritamente segundo .agents/analyst.md.
Lê docs/CONSTITUTION.md e docs/SPEC.md.
O enunciado oficial do concurso adicionou o seguinte requisito: [COLAR REQUISITO EXTRA AQUI].
Atualiza apenas docs/SPEC.md (sem citar frameworks), docs/PLAN.md e docs/TASKS.md mantendo a ordem Onda 1 Backend -> Onda 2 Frontend.
Antes de finalizar, lista exatamente 3 ambiguidades para o Portão Humano 1.
PROIBIDO criar, ler ou editar ficheiros em backend/ ou frontend/.
```

---

# PREFLIGHT — AMBIENTE DO PC DO CONCURSO (PROMPT 0 — PRIMEIRO DE TODOS)

### `T-00` — Verificar Ambiente & Preparar Dependências (`ENV_STATUS.txt`)
*Terminal antes do prompt:* `git checkout -b feat/T-00`
```text
Atua segundo .agents/dev.md (Modo Silencioso).
Lê docs/CONSTITUTION.md e docs/TASKS.md (APENAS T-00).
Executa APENAS T-00: verifica em 1 comando versões de python, pip, node, npm e git neste PC e se fastapi/uvicorn/pydantic/requests/pytest/httpx já estão instalados.
Comportamento se faltar algo:
- Se faltarem pacotes Python e houver rede: cria backend/.venv e instala apenas fastapi uvicorn pydantic requests pytest httpx (máx. 1 tentativa; nunca entrar em loop nem contornar permissões do SO).
- Se Python < 3.11 ou Node < 22: NÃO instales novo runtime; regista PY_COMPAT / NODE_COMPAT em ENV_STATUS.txt para T-01..T-08 adaptarem automaticamente.
- Se não houver rede ou faltar Python/Node no sistema: regista o bloqueio exato em ENV_STATUS.txt e para imediatamente.
Cria APENAS ENV_STATUS.txt (máx. 6 linhas). PROIBIDO abrir JSONs em backend/data/ ou frontend/src/data/geo/ ou criar código/testes.
Resposta final <= 6 linhas: versões detetadas, estado (OK ou BLOQUEADO: <motivo>) e "Roda Git + /clear".
```
*Git + `/clear` após `T-00` (se estado = OK):*
```bash
git status --short && git add ENV_STATUS.txt docs/AI_AUDIT_LOG.md && git commit -m "chore(T-00): verify contest PC environment and record ENV_STATUS" && git checkout main && git merge --no-ff feat/T-00 -m "Merge PR: T-00 environment verified" && git push origin main
# 👉 AGORA DIGITA /clear NO CHAT
```

---

# ONDA 1 — BACKEND (`backend/`)

## Sessão 2A — QA Adversarial Backend (Fase RED)
*Terminal antes do prompt:* `git checkout -b feat/tests-backend-red`
```text
Atua estritamente segundo .agents/qa.md para a ONDA 1 (BACKEND).
Lê APENAS docs/CONSTITUTION.md e docs/SPEC.md (Parte I).
Cria em backend/tests/ a suíte caixa-preta (pytest + TestClient) cobrindo AC-B01..AC-B10:
- backend/tests/conftest.py (reset rate limiter e modo offline determinístico)
- backend/tests/test_contracts_and_security.py (AC-B01, AC-B03 RFC 9457, AC-B04 paginação, AC-B08 413 >64KB e 429 Retry-After por IP, AC-B09 X-Correlation-ID e máscara de IP/segredos nos logs)
- backend/tests/test_deterministic_engine.py (AC-B02 paridade /evaluate vs /advisory + UUID, AC-B05 Cacimbo Julho=DESFAVORAVEL e Novembro Huambo=FAVORAVEL, AC-B10 /map-overview e /optimal-planting Huíla 38% 9 de 24 épocas)
- backend/tests/test_cognitive_and_concurrency.py (AC-B06 fallback offline sem chaves LLM, zero jargão proibido e zero "100%", AC-B07 áudio sem Markdown, cache_key normalizada e ThreadPoolExecutor)

PROIBIDO ler ou editar backend/src/, backend/data/*.json ou frontend/. No fim, lembra-me de fazer o Git e /clear.
```
*Git + `/clear` após Sessão 2A (copia e cola no terminal):*
```bash
git status --short && git add backend/tests/ docs/AI_AUDIT_LOG.md && git commit -m "test(red): backend acceptance and security suite AC-B01..AC-B10" && git checkout main && git merge --no-ff feat/tests-backend-red -m "Merge QA: backend RED tests approved" && git push origin main
# 👉 AGORA DIGITA /clear NO CHAT
```

---

## Sessão 3A — Developer Backend (`T-01`..`T-03` — Fase GREEN)

### `T-01` — Domínio, Baseline JSON & Motor Determinístico
*Terminal antes do prompt:* `git checkout -b feat/T-01`
```text
Atua estritamente segundo .agents/dev.md em Modo Orchestrator (Planner + Executor).
Lê docs/CONSTITUTION.md, docs/SPEC.md, docs/PLAN.md, docs/TASKS.md e ENV_STATUS.txt.
1) Como Planner (máx. 3 bullets <= 40 palavras), valida guardrails de T-01 (DTOs frozen=True, carregamento runtime de backend/data/processed_baseline.json pelo schema de PLAN.md, motor determinístico sem jargão nem "100%").
2) Como Executor, implementa EXCLUSIVAMENTE T-01 em backend/ conforme docs/TASKS.md.
PROIBIDO abrir backend/data/*.json, tocar em backend/tests/, frontend/ ou docs/SPEC.md. No fim, lista só os ficheiros criados e lembra-me de fazer o Git e /clear.
```
*Git + `/clear` após `T-01`:*
```bash
git status --short && git diff --stat && git add backend/requirements.txt backend/src/ docs/AI_AUDIT_LOG.md && git commit -m "feat(T-01): backend domain, baseline loader and deterministic engine" && git checkout main && git merge --no-ff feat/T-01 -m "Merge PR: T-01 approved" && git push origin main
# 👉 AGORA DIGITA /clear NO CHAT
```

### `T-02` — Camada HTTP Magra, RFC 9457, Rate Limiter & Logs
*Terminal antes do prompt:* `git checkout -b feat/T-02`
```text
Atua estritamente segundo .agents/dev.md em Modo Orchestrator (Planner + Executor).
Lê docs/CONSTITUTION.md, docs/SPEC.md, docs/PLAN.md e docs/TASKS.md.
1) Como Planner (máx. 5 linhas), valida middlewares (CORSMiddleware externo > CorrelationIdMiddleware > RateLimitMiddleware 64KB/429), RFC 9457 ProblemDetails e máscara de IPs/segredos nos logs.
2) Como Executor, implementa EXCLUSIVAMENTE T-02 em backend/ conforme docs/TASKS.md.
PROIBIDO abrir backend/data/*.json, tocar em backend/tests/, frontend/ ou docs/SPEC.md. No fim, lista só os ficheiros alterados e lembra-me de fazer o Git e /clear.
```
*Git + `/clear` após `T-02`:*
```bash
git status --short && git diff --stat && git add backend/src/ docs/AI_AUDIT_LOG.md && git commit -m "feat(T-02): thin HTTP routes, RFC 9457, rate limiter and masked logs" && git checkout main && git merge --no-ff feat/T-02 -m "Merge PR: T-02 approved" && git push origin main
# 👉 AGORA DIGITA /clear NO CHAT
```

### `T-03` — Weather Service, Plano Cognitivo, Áudio Cache & Explorer
*Terminal antes do prompt:* `git checkout -b feat/T-03`
```text
Atua estritamente segundo .agents/dev.md em Modo Orchestrator (Planner + Executor).
Lê docs/CONSTITUTION.md, docs/SPEC.md, docs/PLAN.md e docs/TASKS.md.
1) Como Planner (máx. 5 linhas), valida timeouts (8s clima / 12s LLM attempts=1), caches LRU thread-safe TTL 600s, filtro anti-jargão/Markdown e fallback 100% offline.
2) Como Executor, implementa EXCLUSIVAMENTE T-03 em backend/ conforme docs/TASKS.md.
PROIBIDO abrir backend/data/*.json, tocar em backend/tests/, frontend/ ou docs/SPEC.md. No fim, lista só os ficheiros alterados e lembra-me de rodar pytest, Git e /clear.
```
*Validação + Git + `/clear` após `T-03` (Fim da Onda 1 Backend):*
```bash
cd backend && pytest -q && cd .. && git status --short && git add backend/src/ docs/AI_AUDIT_LOG.md && git commit -m "feat(T-03): weather, cognitive advisory, audio cache and explorer" && git checkout main && git merge --no-ff feat/T-03 -m "Merge PR: T-03 approved (Backend 100% GREEN)" && git push origin main
# 👉 AGORA DIGITA /clear NO CHAT
```

---

# ONDA 2 — FRONTEND (`frontend/`)

## Sessão 2B — QA Adversarial Frontend (Fase RED)
*Terminal antes do prompt:* `git checkout -b feat/tests-frontend-red`
```text
Atua estritamente segundo .agents/qa.md para a ONDA 2 (FRONTEND).
Lê APENAS docs/CONSTITUTION.md e docs/SPEC.md (Parte II + contratos Parte I).
Cria em frontend/tests/ a suíte caixa-preta (Vitest + Testing Library + jsdom) cobrindo AC-F01..AC-F10:
- frontend/tests/setup.js (jest-dom + mocks de fetch, speechSynthesis e clipboard)
- frontend/tests/test_api_and_satellite.test.js (AC-F03 decoder SMAP RGB→m³/m³, AC-F08 X-Correlation-ID + ProblemDetails 422/429 Retry-After e falha de rede)
- frontend/tests/test_home_and_navigation.test.jsx (AC-F01 Home Radar real 219.5/152.9/137.6 mm + Modal Vídeo, AC-F02 seleção partilhada /mapa->/ciclo->/consulta, AC-F09 troca PT↔EN)
- frontend/tests/test_consultation_and_cycle.test.jsx (AC-F04 Ciclo 52s + risco IMERG Huíla 38% 9 de 24 épocas, AC-F05 /evaluate+/advisory paralelos com score N/100 nunca % + FallbackNotice, AC-F06 áudio + fallback voz, AC-F07 relatório, AC-F10 anti-XSS)

PROIBIDO ler ou editar frontend/src/, frontend/src/data/geo/*.json ou backend/. No fim, lembra-me de fazer o Git e /clear.
```
*Git + `/clear` após Sessão 2B:*
```bash
git status --short && git add frontend/tests/ docs/AI_AUDIT_LOG.md && git commit -m "test(red): frontend acceptance suite AC-F01..AC-F10" && git checkout main && git merge --no-ff feat/tests-frontend-red -m "Merge QA: frontend RED tests approved" && git push origin main
# 👉 AGORA DIGITA /clear NO CHAT
```

---

## Sessão 3B — Developer Frontend (`T-04`..`T-07` — Fase GREEN)

### `T-04` — Base SPA, Design System, i18n, API RFC 9457 & Satélite SMAP
*Terminal antes do prompt:* `git checkout -b feat/T-04`
```text
Atua estritamente segundo .agents/dev.md em Modo Orchestrator (Planner + Executor).
Lê docs/CONSTITUTION.md, docs/SPEC.md, docs/PLAN.md, docs/TASKS.md e ENV_STATUS.txt.
1) Como Planner (máx. 3 bullets <= 40 palavras), valida tokens Dark Technology WCAG AA, cliente HTTP X-Correlation-ID + ProblemDetails 422/429, decoder SMAP L4 em m³/m³, formatador N/100 anti-XSS e favicon/OG.
2) Como Executor, implementa EXCLUSIVAMENTE T-04 em frontend/ conforme docs/TASKS.md.
PROIBIDO abrir frontend/src/data/geo/*.json, tocar em backend/, frontend/tests/ ou docs/SPEC.md. No fim, lista só os ficheiros criados e lembra-me do Git e /clear.
```
*Git + `/clear` após `T-04`:*
```bash
git status --short && git add frontend/package.json frontend/vite.config.js frontend/index.html frontend/public/ frontend/src/ docs/AI_AUDIT_LOG.md && git commit -m "feat(T-04): frontend foundation, design tokens, RFC 9457 API and SMAP decoder" && git checkout main && git merge --no-ff feat/T-04 -m "Merge PR: T-04 approved" && git push origin main
# 👉 AGORA DIGITA /clear NO CHAT
```

### `T-05` — Layout, Navegação SPA, Home, Radar NASA & Modal Vídeo
*Terminal antes do prompt:* `git checkout -b feat/T-05`
```text
Atua estritamente segundo .agents/dev.md em Modo Orchestrator (Planner + Executor).
Lê docs/CONSTITUTION.md, docs/SPEC.md, docs/PLAN.md e docs/TASKS.md.
1) Como Planner (máx. 5 linhas), valida mobile-first (375px), header limpo sem botão consulta duplicado, Radar SVG real das 3 províncias e Modal Vídeo https://youtu.be/ZNj6ia1qK0s.
2) Como Executor, implementa EXCLUSIVAMENTE T-05 em frontend/ conforme docs/TASKS.md.
PROIBIDO abrir frontend/src/data/geo/*.json, tocar em backend/, frontend/tests/ ou docs/SPEC.md. No fim, lista só os ficheiros alterados e lembra-me do Git e /clear.
```
*Git + `/clear` após `T-05`:*
```bash
git status --short && git add frontend/src/ docs/AI_AUDIT_LOG.md && git commit -m "feat(T-05): layout, SPA routing, Home Radar and demo video modal" && git checkout main && git merge --no-ff feat/T-05 -m "Merge PR: T-05 approved" && git push origin main
# 👉 AGORA DIGITA /clear NO CHAT
```

### `T-06` — Mapa Interactivo (GeoJSON Real + Sentinel-2/SMAP) & Ciclo (52s)
*Terminal antes do prompt:* `git checkout -b feat/T-06`
```text
Atua estritamente segundo .agents/dev.md em Modo Orchestrator (Planner + Executor).
Lê docs/CONSTITUTION.md, docs/SPEC.md, docs/PLAN.md e docs/TASKS.md.
1) Como Planner (máx. 5 linhas), valida importação em runtime dos GeoJSON em frontend/src/data/geo/ pelo schema de PLAN.md (SVG nativo sem libs pesadas), botão único de imagem real/solo, tooltip SMAP m³/m³ ao cursor/toque e ciclo 52s + risco IMERG.
2) Como Executor, implementa EXCLUSIVAMENTE T-06 em frontend/ conforme docs/TASKS.md.
PROIBIDO abrir frontend/src/data/geo/*.json, tocar em backend/, frontend/tests/ ou docs/SPEC.md. No fim, lista só os ficheiros alterados e lembra-me do Git e /clear.
```
*Git + `/clear` após `T-06`:*
```bash
git status --short && git add frontend/src/ docs/AI_AUDIT_LOG.md && git commit -m "feat(T-06): real GeoJSON Angola map, Sentinel-2/SMAP inspector and 52w cycle" && git checkout main && git merge --no-ff feat/T-06 -m "Merge PR: T-06 approved" && git push origin main
# 👉 AGORA DIGITA /clear NO CHAT
```

### `T-07` — Consulta Agrícola, Áudio Web Speech API & Relatório
*Terminal antes do prompt:* `git checkout -b feat/T-07`
```text
Atua estritamente segundo .agents/dev.md em Modo Orchestrator (Planner + Executor).
Lê docs/CONSTITUTION.md, docs/SPEC.md, docs/PLAN.md e docs/TASKS.md.
1) Como Planner (máx. 5 linhas), valida /evaluate+/advisory paralelos, score N/100 (nunca %), FallbackNotice, áudio Web Speech API com fallback seguro, relatório imprimível/partilhável e anti-XSS.
2) Como Executor, implementa EXCLUSIVAMENTE T-07 em frontend/ conforme docs/TASKS.md.
PROIBIDO abrir frontend/src/data/geo/*.json, tocar em backend/, frontend/tests/ ou docs/SPEC.md. No fim, lista só os ficheiros alterados e lembra-me de rodar build/testes, Git e /clear.
```
*Validação Final + Git + Push após `T-07` (Código 100% GREEN!):*
```bash
cd frontend && npm install && npm run lint && npm test && npm run build && cd .. && git status --short && git add frontend/src/ docs/AI_AUDIT_LOG.md && git commit -m "feat(T-07): consultation, Web Speech audio and printable report" && git checkout main && git merge --no-ff feat/T-07 -m "Merge PR: T-07 approved (Monorepo 100% GREEN)" && git push origin main
# 👉 AGORA DIGITA /clear NO CHAT
```

---

# FECHO FINAL — `README.md` PARA AVALIADORES NO GITHUB

### `T-08` — Gerar `README.md` Completo (Só no Final, com Tudo Testado)
*Terminal antes do prompt:* `git checkout -b feat/T-08`
```text
Lê docs/CONSTITUTION.md, docs/SPEC.md, docs/PLAN.md, docs/TASKS.md, ENV_STATUS.txt, backend/.env.example, frontend/.env.example, backend/requirements.txt e frontend/package.json.
Executa EXCLUSIVAMENTE T-08: cria o ficheiro README.md na raiz do repositório em Português profissional (pronto para avaliadores no GitHub).
Inclui obrigatoriamente:
1) Resumo executivo, problema (ODS 2 Angola) e link do vídeo demo (https://youtu.be/ZNj6ia1qK0s) + espaço no topo para URLs de deploy (Render/Vercel);
2) Secção explícita de Pré-requisitos & Dependências: versões exactas (Python 3.11+, pip/venv, Node.js 22+, npm, Git), tabela completa de todas as dependências de backend/requirements.txt e frontend/package.json com o papel de cada uma, e matriz de serviços externos opcionais (Open-Meteo, Gemini/OpenAI, Sentinel-2, Esri, NASA GIBS SMAP) + fallback automático;
3) Quickstart à prova de falhas para Windows (PowerShell) e Linux/Mac (passo-a-passo exacto para instalar dependências e subir backend :8000 e frontend :5173);
4) Secção clara de Variáveis de Ambiente (.env.example) explicando: (a) nenhuma chave real é commitada no Git por segurança OWASP/CodeFast (evitando revogação automática), (b) 100% das funcionalidades rodam SEM falhas mesmo sem GEMINI_API_KEY via baseline NASA 2000-2024 + síntese/áudio local, e (c) como ativar opcionalmente GEMINI_API_KEY em backend/.env local ou nas env vars do servidor;
5) Tabela de endpoints (/health e /api/v1/*), smoke-test rápido, comandos de testes (pytest, npm test, npm lint, npm build) e segurança (RFC 9457, rate limit, X-Correlation-ID, mascaramento de logs);
6) Secção de Metodologia SDD (links para docs/CONSTITUTION.md, SPEC.md, PLAN.md, TASKS.md e AI_AUDIT_LOG.md).

PROIBIDO abrir backend/data/*.json, frontend/src/data/geo/*.json ou package-lock.json, alterar código/testes ou colocar qualquer chave real. Resposta final <= 2 linhas: apenas "OK T-08: README.md criado. Roda Git push final + /clear".
```
*Git Push Final após `T-08` (Repositório pronto para avaliação!):*
```bash
git status --short && git add README.md docs/AI_AUDIT_LOG.md && git commit -m "docs(T-08): add complete evaluator README with Windows/Linux setup and zero-key guide" && git checkout main && git merge --no-ff feat/T-08 -m "Merge PR: T-08 README finalized" && git push origin main
# 👉 AGORA DIGITA /clear NO CHAT
```

---

## TEMPLATE DE CORREÇÃO CIRÚRGICA
```text
[CORREÇÃO T-XX | Ref: AC-YY]
Problema detetado: <colar linha exata do erro do pytest/vitest ou diff>.
Restrição: Altera APENAS <backend/src/... ou frontend/src/...>. PROIBIDO ler JSONs de data/geo, modificar tests/ ou docs/SPEC.md.
Comportamento esperado: <descrever em 1 frase o contrato exigido pelo AC-YY>.
```
