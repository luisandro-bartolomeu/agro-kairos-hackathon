# Pull Request — Checklist Obrigatório Monorepo (SDD & CodeFast)

**Onda:** `Onda 1 Backend` / `Onda 2 Frontend`
**Tarefa:** `T-XX`
**Critérios de Aceitação Cobertos:** `AC-BXX` / `AC-FXX`
**Branch:** `feat/T-XX`

## 1. Isolamento SDD e Diff
- [ ] Implementado estritamente segundo `docs/SPEC.md` e `docs/PLAN.md` (zero *scope creep*).
- [ ] `git diff --stat` revisto manualmente pelo engenheiro humano (< 3 min de leitura).
- [ ] `backend/tests/` e `frontend/tests/` **não** foram modificados pelo agente Developer durante a fase GREEN.
- [ ] `docs/AI_AUDIT_LOG.md` atualizado com prompts, decisões e correções desta tarefa.

## 2. Guardrails Backend (`T-01`..`T-03` em `backend/`)
- [ ] Zero segredos hardcoded (apenas `os.getenv`); IPs e credenciais mascarados nos logs.
- [ ] DTOs `frozen=True`; IDs não sequenciais (`UUID`); erros 4xx/429/413 em `ProblemDetails` (RFC 9457).
- [ ] `X-Correlation-ID` propagado em pedidos, respostas, erros e logs estruturados JSON.
- [ ] Payload `> 64 KB` → `413`; rate limiter LRU thread-safe (`429` + `Retry-After` + `X-RateLimit-*` + CORS preservado).
- [ ] Timeouts explícitos (`8s` clima, `12s` LLM `attempts=1`), paginação validada e fallback 100% offline/local.
- [ ] Decisão determinística (`FAVORAVEL`/`AGUARDAR`/`DESFAVORAVEL`), `score_confianca` (`0–100`), zero jargão proibido nem `"100%"`.

## 3. Guardrails Frontend (`T-04`..`T-07` em `frontend/`)
- [ ] Bundle final de produção `< 500 KB` gzip, mobile-first (`375px`..`1440px`), SVG nativo sem libs pesadas.
- [ ] Paleta NASA Earth Science Dark Technology com contraste WCAG 2.2 AA (`>= 4.5:1`) e zero `dangerouslySetInnerHTML`.
- [ ] Envia `X-Correlation-ID`, trata `ProblemDetails` (`422`, `429` com `Retry-After`, rede) e partilha seleção entre `/mapa`, `/ciclo` e `/consulta`.
- [ ] `score_confianca` sempre em `N/100` (nunca `%`), `FallbackNotice` visível, SMAP em `m³/m³` ao cursor/toque (botão único), áudio Web Speech API + fallback, relatório e i18n `PT`/`EN`.

## 4. Verificação Automatizada
- [ ] Backend (`backend/`): `pytest -q` 100% GREEN.
- [ ] Frontend (`frontend/`): `npm run lint` (0 erros), `npm test` (100% GREEN) e `npm run build` (`< 500 KB` gzip).
