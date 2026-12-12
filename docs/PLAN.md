# PLAN.md — Desenho Técnico & Arquitetura Monorepo (Backend → Frontend)

Este documento define o **como técnico** para cumprir `docs/CONSTITUTION.md` e `docs/SPEC.md` num único repositório limpo (`backend/` + `frontend/`), pronto para deploy em Render + Vercel e execução 100% offline.

---

## 1. Estrutura do Monorepo
```text
agrokairos/
├── .agents/
│   ├── analyst.md
│   ├── qa.md
│   └── dev.md
├── .github/
│   └── pull_request_template.md
├── docs/
│   ├── CONSTITUTION.md
│   ├── SPEC.md
│   ├── PLAN.md
│   ├── TASKS.md
│   ├── AI_AUDIT_LOG.md
│   └── PROMPTS_CONCURSO.md
├── backend/                             # ONDA 1 — Python 3.11+, FastAPI, Pydantic v2, pytest
│   ├── data/                            # DADOS PRÉ-PROCESSADOS (PROIBIDO IA LER — carregar em runtime!)
│   │   ├── processed_baseline.json      # 44 KB: séries 2000–2024 (mensal 1..12, semanal 1..52, tendências)
│   │   └── imerg_manifest.json          # 1.7 KB: metadados NASA GPM IMERG V07 (25 anos)
│   ├── requirements.txt                 # fastapi, uvicorn, pydantic, requests, pytest, httpx
│   ├── src/
│   │   ├── __init__.py
│   │   ├── main.py                      # create_app(), CORSMiddleware externo, middlewares, handlers RFC 9457
│   │   ├── api/
│   │   │   ├── __init__.py
│   │   │   ├── middleware.py            # CorrelationIdMiddleware + RateLimitMiddleware (LRU + 64 KB cap)
│   │   │   ├── errors.py                # Builders & handlers RFC 9457 ProblemDetails
│   │   │   └── routes.py                # Routers magros (/health, /api/v1/*)
│   │   ├── domain/
│   │   │   ├── __init__.py
│   │   │   ├── models.py                # DTOs Pydantic v2 frozen=True + validadores estritos
│   │   │   └── catalog.py               # 3 províncias, 33 municípios (lat/lon), 5 culturas
│   │   ├── infrastructure/
│   │   │   ├── __init__.py
│   │   │   ├── logging_utils.py         # Logging JSON estruturado + máscara de IP/segredos
│   │   │   ├── baseline_store.py        # Baseline 2000–2024 verificado (offline-first, imutável)
│   │   │   └── rate_limiter.py          # SlidingWindowRateLimiter (threading.Lock + OrderedDict LRU 10k)
│   │   └── services/
│   │       ├── __init__.py
│   │       ├── weather_service.py       # Open-Meteo (timeout 8s, cache TTL 600s) + fallback NASA POWER
│   │       ├── decision_service.py      # Motor determinístico puro (RN-B01, RN-B02, RN-B06)
│   │       ├── advisory_service.py      # Gemini/OpenAI opcional (12s, attempts=1) + fallback local + cache TTL 600s
│   │       └── explorer_service.py      # map-overview paralelo (ThreadPoolExecutor) + optimal-planting (52s/12m + IMERG)
│   └── tests/                           # QA Onda 1 (pytest + TestClient)
│       ├── conftest.py
│       ├── test_contracts_and_security.py
│       ├── test_deterministic_engine.py
│       └── test_cognitive_and_concurrency.py
└── frontend/                            # ONDA 2 — React 19, Vite, Tailwind CSS v4 (< 500 KB gzip), Vitest
    ├── index.html                       # Favicon SVG + meta tags Open Graph / Twitter
    ├── package.json
    ├── vite.config.js                   # Vite + Tailwind v4 + Vitest (jsdom)
    ├── public/
    │   └── favicon.svg                  # Gota AgroKairos (#00A6D6)
    ├── src/
    │   ├── main.jsx
    │   ├── App.jsx                      # Router leve History API (/, /mapa, /ciclo, /consulta)
    │   ├── styles/index.css             # Tokens NASA Earth Science Dark Technology (WCAG AA) + @media print
    │   ├── config/
    │   │   ├── env.js                   # VITE_API_BASE_URL (default http://localhost:8000)
    │   │   └── catalogFallback.js       # 3 províncias, 33 municípios (lat/lon), 5 culturas, baseline Nov
    │   ├── data/geo/                    # GEOJSON REAL (PROIBIDO IA LER — importar em runtime!)
    │   │   ├── angola-provincias-2021.json           # 204 KB: 18 províncias (properties: {iso, nome})
    │   │   └── angola-municipios-planalto-2006.json  # 147 KB: 33 municípios (properties: {id, nome, provincia, provincia_iso})
    │   ├── i18n/
    │   │   ├── translations.js          # Dicionário PT e EN (zero jargão proibido)
    │   │   └── I18nContext.jsx
    │   ├── contexts/ExplorerSelectionContext.jsx
    │   ├── services/api.js              # fetch + X-Correlation-ID + AbortController (15s) + parser ProblemDetails
    │   ├── utils/
    │   │   ├── satelliteImagery.js      # Sentinel-2 STAC 10m + Esri fallback + NASA GIBS SMAP L4 decoder RGB→m³/m³
    │   │   ├── formatters.js            # score_confianca -> "N/100" + renderização segura anti-XSS
    │   │   └── report.js                # Relatório imprimível (window.print) e copiável (clipboard)
    │   ├── components/
    │   │   ├── layout/Header.jsx
    │   │   ├── layout/Footer.jsx
    │   │   ├── home/HeroLiveRadar.jsx
    │   │   ├── home/HeroVideoModal.jsx
    │   │   ├── explorer/AngolaMapSvg.jsx
    │   │   ├── explorer/SatelliteInspectorModal.jsx
    │   │   ├── explorer/AgroCycleRing.jsx
    │   │   └── consultation/VerdictCard.jsx, AudioSummaryButton.jsx, ReportActions.jsx
    │   └── pages/HomePage.jsx, MapExplorerPage.jsx, CycleExplorerPage.jsx, ConsultationPage.jsx, NotFoundPage.jsx
    └── tests/                           # QA Onda 2 (Vitest + Testing Library)
        ├── setup.js
        ├── test_api_and_satellite.test.js
        ├── test_home_and_navigation.test.jsx
        └── test_consultation_and_cycle.test.jsx
```

---

## 2. Desenho Técnico — Parte I: Backend (`backend/`)
- **DTOs & Validação (`backend/src/domain/`):** Pydantic v2 com `ConfigDict(frozen=True)`. Normalização case/acento-tolerante de província/município/cultura; município incompatível → `422`. IDs rastreáveis via `uuid.uuid4()`.
- **Baseline Offline (`baseline_store.py`):** Carrega `backend/data/processed_baseline.json` (e opcionalmente `backend/data/imerg_manifest.json`) via `pathlib.Path` + `json.load()` em runtime, com fallback em memória caso ausente. **PROIBIDO a IA abrir os ficheiros JSON** — usar estritamente este schema verificado:
  - `processed_baseline.json`: `{"metadata": {...}, "provincias": {"Huambo"|"Bié"|"Huíla": {"id", "nome", "coordenadas": {"latitude", "longitude", "altitude_m"}, "zona_agroecologica", "linha_base_mensal": {"1".."12": {"month", "chuva_media_mensal_mm", "probabilidade_dia_chuvoso_pct", "gwetroot_p25", "gwetroot_p50", "gwetroot_p75", "gwettop_media", "temperatura_media_c", "temperatura_max_c", "temperatura_min_c"}}, "curva_sementeira_semanal": {"1".."52": {"week", "probabilidade_sementeira_pct", "gwetroot_mediana", "gwettop_media"}}, "analise_tendencias_mann_kendall": {...}}}}`
  - `imerg_manifest.json`: `{"source", "produto", "versao_produto", "files_processed": 25, "provinces": {"huambo"|"bie"|"huila": {"nome", "target_coords": {"lat","lon"}, "date_range": {"start","end"}}}}`
  - Constantes verificadas (Nov / IMERG): Huambo `219.5 mm / 0.48 / sem47 68% / 0%`, Bié `152.9 mm / 0.30 / sem47 60% / 8%`, Huíla `137.6 mm / 0.44 / sem47 24% / 38% (9 de 24 épocas)`. Cacimbo (Mai–Ago) `< 10 mm / <= 0.22` → `DESFAVORAVEL`.
- **Middlewares & Segurança (`api/middleware.py`, `api/errors.py`, `infrastructure/`):**
  - Ordem em `create_app()`: `RateLimitMiddleware` → `CorrelationIdMiddleware` → `CORSMiddleware` (CORS mais externo preserva headers em `429`/`413`).
  - `Content-Length > 65536` → `HTTP 413` `ProblemDetails`.
  - `SlidingWindowRateLimiter` (`threading.Lock`, `OrderedDict` LRU `max_keys=10_000`, janela `60s`: `health=300`, `ai=20`, `compute=45`, `general=120`) → `429` + `Retry-After` + `X-RateLimit-*`.
  - `logging_utils.py`: JSON estruturado com `correlation_id`, `mask_ip("203.0.113.77") -> "203.0.113.***"`, redação de `AIza...`, `sk-...`, `Bearer ...`.
- **Plano Cognitivo & Explorer (`advisory_service.py`, `explorer_service.py`):**
  - LLM opcional (só se env key definida e `OFFLINE_MODE != "true"`), timeout `12s`, `attempts=1`, fallback local determinístico (`fonte_sintese="local"`).
  - Cache LRU thread-safe (`max=256`, TTL `600s`) validado por `(cache_key, status, score_confianca)`; sanitizador bloqueia jargão proibido e remove Markdown em `resumo_audio`.

---

## 3. Desenho Técnico — Parte II: Frontend (`frontend/`)
- **Design System (`frontend/src/styles/index.css`):** NASA Earth Science Dark Technology (WCAG 2.2 AA `>= 4.5:1`): `#080F1E`, `#0B1D35`, `#EAF2F8`, `#647F9B`, `#00A6D6`, `#6F9BFD`, gradiente de ação `#4B31D6 → #2B6AFD → #138CB8` (texto branco), estados `#22A06B` / `#E58A32` / `#FC3D21`.
- **Cliente HTTP (`frontend/src/services/api.js`):** Envia `X-Correlation-ID` (`crypto.randomUUID()`), `AbortController` timeout `15s`, cache leve em memória (`60s`) para catálogos, parser `ApiProblemError` para RFC 9457 (`422`, `429` + `Retry-After`, rede).
- **Mapa Vetorial Real (`AngolaMapSvg.jsx`):** Importa directamente os GeoJSON reais já no disco (`import provinciasGeo from '../../data/geo/angola-provincias-2021.json'` e `import municipiosGeo from '../../data/geo/angola-municipios-planalto-2006.json'`) — **PROIBIDO a IA abrir estes JSONs**. Schema verificado:
  - `angola-provincias-2021.json`: `FeatureCollection` (18 features `Polygon`/`MultiPolygon`), `properties: { iso: "AO-HUA", nome: "Huambo" }`.
  - `angola-municipios-planalto-2006.json`: `FeatureCollection` (33 features), `properties: { id, nome: "Caála", provincia: "Huambo", provincia_iso: "AO-HUA" }`.
- **Satélite Real & Decoder SMAP (`frontend/src/utils/satelliteImagery.js`):**
  - Sentinel-2 L2A STAC (`planetarycomputer.microsoft.com/api/stac/v1/search`, `spanLon=0.035` ~3.5 km, `<25%` nuvens) com cache em memória + fallback Esri World Imagery (`EPSG:4326`).
  - NASA GIBS WMS `SMAP_L4_Analyzed_Root_Zone_Soil_Moisture` transparente amostrado via `<canvas>` oculto ao cursor/toque; `decodeSmapSoilMoistureColor(r,g,b,a)` projeta nos 7 stops oficiais NASA (`0.000` laranja `[255,162,0]` → `0.113` amarelo → `0.234` verde → `0.350` ciano → `0.471` azul → `0.590` azul-escuro → `0.700` cinza) devolvendo `{ moisture, tier, rgb }` em **`m³/m³`**.
- **Anti-XSS, Voz & Relatório:** Parsing seguro em nós React (zero `dangerouslySetInnerHTML`); Web Speech API (`pt-PT`/`en-US`) com `speechSynthesis.cancel()` no unmount e fallback de transcrição limpa; `window.print()` + `navigator.clipboard.writeText`.
