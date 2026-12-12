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

## Correções Cirúrgicas
- *(Registar sempre que usar `[CORREÇÃO T-XX | Ref: AC-YY]`.)*
