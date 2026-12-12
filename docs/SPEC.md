# SPEC.md — AgroKairos Monorepo (v3 · Contrato Funcional Backend → Frontend)

> **Nota SDD:** Este documento define **o quê** e **o porquê** do sistema completo (primeiro **Backend**, depois **Frontend**), sem mencionar frameworks, linguagens ou bibliotecas específicas.

---

## 1. Problema de Negócio, Objetivo (ODS 2) e Domínio Comum
No Planalto Central de Angola (**Huambo, Bié e Huíla**), agricultores familiares e cooperativas que seguem calendários agrícolas fixos enfrentam elevado risco de **falsa partida das chuvas** (na Huíla, **38% das últimas 24 épocas** registaram falsos inícios).

O **AgroKairos** (alinhado ao **ODS 2 — Fome Zero e Agricultura Sustentável, Metas 2.3 e 2.4**) combina 25 anos de séries históricas (2000–2024), condições recentes ou climatologia histórica e interface web leve em **Português (`pt`)** e **Inglês (`en`)**, separando estritamente:
- **Plano Determinístico:** avaliação agronómica auditável, `score_confianca` (`0–100`), risco de falsa partida e proteção anti-DoS.
- **Plano Cognitivo:** redação opcional em linguagem formal simples e resumo falado em áudio, com fallback determinístico 100% offline.

### Domínio Oficial Compartilhado
- **Províncias (3) & Municípios (33):**
  - **Huambo (11):** Huambo, Bailundo, Caála, Catchiungo, Chicala-Choloanga, Chinjenje, Ecunha, Londuimbali, Longonjo, Mungo, Ucuma.
  - **Bié (9):** Kuito, Andulo, Camacupa, Catabola, Chinguar, Chitembo, Cuemba, Cunhinga, Nharea.
  - **Huíla (13):** Lubango, Caconda, Cacula, Caluquembe, Chiange, Chibia, Chicomba, Chipindo, Humpata, Jamba, Kuvango, Matala, Quilengues.
- **Culturas (5):** `Milho`, `Feijão`, `Soja`, `Mandioca`, `Arroz`.
- **Idiomas:** `pt` (predefinido; aceita `pt-*`) e `en` (aceita `en-*`); qualquer outro → `422`.
- **Estados determinísticos:** `FAVORAVEL`, `AGUARDAR`, `DESFAVORAVEL`.
- **Referência Verificada de Novembro (2000–2024):**
  - **Huambo:** chuva `219.5 mm`, humidade raiz `0.48`, sem. 47 `68%`, falsos inícios `0%` (`0 de 24 épocas`, IC90 `0–14%`).
  - **Bié:** chuva `152.9 mm`, humidade raiz `0.30`, sem. 47 `60%`, falsos inícios `8%` (`2 de 24 épocas`, IC90 `2–26%`).
  - **Huíla:** chuva `137.6 mm`, humidade raiz `0.44`, sem. 47 `24%`, falsos inícios `38%` (`9 de 24 épocas`, IC90 `21–57%`).

---

# PARTE I — BACKEND (ONDA 1)

## 2. Contratos de Interface HTTP/JSON
- **`GET /health` (`200`):** `{"status":"healthy","baseline_ready":true,"provincias_ativas":[...],"culturas_ativas":[...],"data_servidor":"YYYY-MM-DD"}`.
- **Catálogos Paginados (`200`):**
  - `GET /api/v1/provinces?page=1&page_size=20`
  - `GET /api/v1/crops?lang=pt&page=1&page_size=20`
  - `GET /api/v1/municipalities?provincia=Huambo&page=1&page_size=20`
  - Resposta padrão: `{"items":[...],"page":1,"page_size":20,"total":N,"total_pages":M}` (`page < 1` ou `page_size > 100` → `422`).
- **Corpo comum (`POST /api/v1/evaluate`, `/api/v1/advisory`, `/api/v1/audio-summary`):**
  ```json
  {"provincia":"Huambo","municipio":"Caála","cultura":"Milho","data_consulta":"2026-11-15","lang":"pt"}
  ```
- **`POST /api/v1/evaluate` (`200`):** `{"evaluation_id":"<uuid4>","status":"FAVORAVEL|AGUARDAR|DESFAVORAVEL","score_confianca":0..100,"metricas":{"chuva_acumulada_recente_mm":25.6,"humidade_solo_raiz":0.48,"previsao_7dias_mm":51.2},"triggers_ativados":[...],"justificacoes_tecnicas":[...],"is_fallback_weather":true,"content_language":"pt"}`.
- **`POST /api/v1/advisory` (`200`):** mesmos `status`, `score_confianca` e `metricas` de `/evaluate` + `advisory_id` (`uuid4`), `recomendacao_extensao`, `is_fallback_weather`, `fonte_sintese` (`gemini|openai|local`), `content_language`.
- **`POST /api/v1/audio-summary` (`200`):** `{"resumo_audio":"texto sem markdown, humidade em por cento","status":"...","score_confianca":82,"provincia":"...","municipio":"...","cultura":"...","data_consulta":"...","content_language":"pt","fonte_sintese":"local","cache_key":"huambo|caala|milho|2026-11-15|pt"}`.
- **`GET /api/v1/map-overview?cultura=Milho&data_consulta=YYYY-MM-DD&provincia=Huambo&lang=pt` (`200`):** estado e métricas das 3 províncias e municípios da província selecionada (mesmo motor de `/evaluate`).
- **`GET /api/v1/optimal-planting?provincia=Huambo&cultura=Milho&municipio=Caála&data_consulta=YYYY-MM-DD&lang=pt` (`200`):** `janela_recomendada`, `ciclo_anual_52s`, `ciclo_mensal_12m`, `risco_falsa_partida` (`probabilidade_pct`, `ic90_pct`, `frequencia_historica`) e `avaliacao_atual`.
- **Erros Padronizados (`400/404/409/413/422/429`) — `ProblemDetails` (RFC 9457, `application/problem+json`):**
  `{"type":"https://agrokairos.ao/errors/...","title":"...","status":422,"detail":"...","instance":"/api/v1/...","correlation_id":"<uuid>"}`.

## 3. Regras de Negócio Backend (`RN-B01`..`RN-B08`)
- **RN-B01 (Determinismo):** `/evaluate` e `/advisory` retornam exatamente o mesmo `status`, `score_confianca` e `metricas` para o mesmo pedido.
- **RN-B02 (Sazonalidade):** Cacimbo (Mai–Ago) com défice hídrico severo → `DESFAVORAVEL`; transição (Set–Out) ou humidade parcial → `AGUARDAR`; Nov–Fev com água suficiente → `FAVORAVEL`.
- **RN-B03 (Fallback 100% Offline):** `data_consulta != hoje` ou falha/timeout externo → climatologia 2000–2024 (`is_fallback_weather=true`); sem chave/falha LLM → síntese local (`fonte_sintese="local"`).
- **RN-B04 (Linguagem Segura):** Zero jargão proibido (`Mann-Kendall`, `SARIMA`, `p-valor`, `P25`, `P50`, `GWETROOT`, `GWETTOP`, `NASA POWER`, `Open-Meteo`, `API`), zero termos informais (`irmão`, `amigo`) e zero `"100%"` nas saídas ao agricultor.
- **RN-B05 (Áudio Limpo & Cache):** `resumo_audio` sem Markdown (`**`, `###`, `*`, `` ` ``) nem decimais `0.xx` para humidade; cache com chave normalizada (`provincia|municipio|cultura|data|lang`), TTL `600s` e invalidação se mudar estado/confiança.
- **RN-B06 (Confiança):** `score_confianca` inteiro em `[0, 100]`, nunca garantia `%`.
- **RN-B07 (Segurança & Anti-DoS):** Payload `> 64 KB` → `413` (`ProblemDetails`). Rate limit por IP em `60s`: IA `20`, Cálculo `45`, Geral `120`, Health `300` → `429` + `Retry-After` + `X-RateLimit-*`.
- **RN-B08 (Rastreabilidade & Privacidade):** Aceitar/gerar `X-Correlation-ID` em todas as respostas, erros e logs; mascarar IPs (`203.0.113.***`) e segredos nos logs.

## 4. Critérios de Aceitação Backend (`AC-B01`..`AC-B10`)
- **AC-B01 (Health):** `GET /health` retorna `200`, `status=="healthy"`, `baseline_ready==true`, 3 províncias e 5 culturas.
- **AC-B02 (Determinismo & Paridade):** `/evaluate` e `/advisory` retornam o mesmo `status`, `score_confianca`, `metricas` e IDs `UUID` não sequenciais.
- **AC-B03 (Validação & RFC 9457):** Província inválida, município incompatível com a província, cultura inválida, data malformada (`2026-02-30`) ou `lang` inválido → `422` em `application/problem+json` com `correlation_id`.
- **AC-B04 (Paginação):** `GET /api/v1/municipalities?provincia=Huambo&page=1&page_size=5` retorna 5 itens, `total==11`, `total_pages==3`; `page_size>100` ou `page<1` → `422`.
- **AC-B05 (Sazonalidade):** `Milho` em `Huambo` em `2026-07-15` (Cacimbo) → `DESFAVORAVEL`; em `2026-11-15` → `FAVORAVEL`.
- **AC-B06 (Offline & Zero Jargão):** Sem rede/chaves LLM, `/advisory` e `/audio-summary` retornam `200`, `is_fallback_weather==true`, `fonte_sintese=="local"`, zero jargão proibido e zero `"100%"`.
- **AC-B07 (Áudio & Concorrência):** `resumo_audio` sem Markdown, `cache_key` normalizada (`" caala "` == `"Caála"`) e execução paralela segura.
- **AC-B08 (Anti-DoS & Rate Limit):** Payload `> 64 KB` → `413`; excesso em `/advisory` → `429` + `Retry-After` + `X-RateLimit-*` mantendo outro IP desbloqueado.
- **AC-B09 (Correlation-ID & Mascaramento):** `X-Correlation-ID: req-abc-123` propagado na resposta e logs; logs mascaram IPs e nunca imprimem segredos.
- **AC-B10 (Mapa & Ciclo):** `/map-overview` e `/optimal-planting` coincidem com `/evaluate`, e `optimal-planting` retorna `risco_falsa_partida` (Huíla = `38%`, `9 de 24 épocas`, IC90).

---

# PARTE II — FRONTEND (ONDA 2)

## 5. Ecrãs e Fluxos de Utilizador (4 Rotas SPA)
1. **Home (`/`):** Cabeçalho limpo (navegação + **Mapa**, **Ciclo**, **Consulta** + seletor `PT`/`EN` + menu mobile, sem botão duplicado de consulta), Hero com CTA Consulta + botão **Ver Demo** (modal vídeo `https://youtu.be/ZNj6ia1qK0s`), **Radar Interactivo das 3 Províncias** com valores reais de Novembro (`219.5`, `152.9`, `137.6 mm`), cenários e fontes. Metadados HTML com favicon e Open Graph (`og:title`, `og:description`, `og:image`).
2. **Mapa (`/mapa`):** Seletores partilhados (cultura, data, província) ligados a `/api/v1/map-overview`, visualização vetorial das 3 províncias e 33 municípios coloridos pelo status, e **um único botão** (*"Ver imagem real / solo"*) que abre o painel de satélite: alternância entre imagem real próxima (~3,5 km, passagem recente sem nuvens ou fallback) e camada de humidade do solo SMAP com **legenda interactiva ao cursor/toque em `m³/m³`** (*Muito Seco* a *Muito Húmido*).
3. **Ciclo (`/ciclo`):** Ligado a `/api/v1/optimal-planting`, exibe janela recomendada, roda/curva anual das 52 semanas/12 meses e cartão de risco de falsa partida (`probabilidade_pct`, `ic90_pct`, `frequencia_historica`).
4. **Consulta (`/consulta`):** Formulário validado (província, município filtrado, cultura, data) que chama `/evaluate` e `/advisory` em paralelo, apresenta estado semântico, `score_confianca` em **`N/100`** (nunca `%`), métricas, `FallbackNotice` quando `is_fallback_weather=true` ou `fonte_sintese="local"`, recomendação renderizada sem HTML inseguro, botão **Áudio** (`/audio-summary` + síntese de voz `PT`/`EN` + transcrição fallback) e **Relatório** imprimível/partilhável.

## 6. Regras de Negócio & UX Frontend (`RN-F01`..`RN-F08`)
- **RN-F01 (Seleção Partilhada):** Província, município, cultura e data sincronizados entre `/mapa`, `/ciclo` e `/consulta` sem pedidos HTTP redundantes.
- **RN-F02 (Unidades & Confiança):** `score_confianca` exclusivamente `N/100` (nunca `%`); SMAP exclusivamente `m³/m³` (`0.00–0.70`).
- **RN-F03 (Transparência Fallback):** `FallbackNotice` obrigatório sempre que `is_fallback_weather=true` ou `fonte_sintese="local"`.
- **RN-F04 (Linguagem Limpa):** Zero jargão proibido nem promessas de `100%`; alternância imediata `PT` ↔ `EN`.
- **RN-F05 (Botão Único de Satélite):** No máximo 1 botão de imagem real/solo por seleção no mapa.
- **RN-F06 (Partilha & Identidade):** Favicon próprio + Open Graph para WhatsApp/redes sociais.
- **RN-F07 (Acessibilidade & Mobile-First):** Contraste WCAG AA (`>= 4.5:1`), navegação por teclado, `aria-live` em alertas e zero overflow horizontal em `375px`.
- **RN-F08 (Anti-XSS):** Nunca injetar HTML bruto vindo da API; tratar `ProblemDetails` (`422`, `429` com `Retry-After`, erro de rede) com mensagens claras e recuperáveis.

## 7. Critérios de Aceitação Frontend (`AC-F01`..`AC-F10`)
- **AC-F01 (Home, Radar & Modal Vídeo):** `/` renderiza Radar real (`219.5`/`152.9`/`137.6 mm`), header limpo sem botão duplicado e modal de vídeo acessível.
- **AC-F02 (Seleção Partilhada):** Alterar província/município/cultura em `/mapa` mantém seleção exata em `/ciclo` e `/consulta`.
- **AC-F03 (Mapa & Decoder SMAP):** Botão único no mapa + decoder SMAP converte RGB oficial em `m³/m³` e classe correta (`veryLow`..`veryHigh`) para o tooltip de cursor/toque.
- **AC-F04 (Ciclo 52s & Risco IMERG):** `/ciclo` exibe 52 semanas, janela recomendada e risco de falsa partida (Huíla `38%`, `9 de 24 épocas`).
- **AC-F05 (Consulta Paralela & Rigor):** `/consulta` dispara `/evaluate` + `/advisory` com `X-Correlation-ID`, mostra `N/100` (nunca `%`) e `FallbackNotice`.
- **AC-F06 (Áudio & Fallback Voz):** Botão Áudio chama `/audio-summary`, lê no idioma ativo com controlo Parar e exibe texto limpo sem falha se o browser não suportar voz.
- **AC-F07 (Relatório):** Gera/copia resumo estruturado ou aciona impressão contendo veredicto, `N/100`, local, cultura, data e recomendação.
- **AC-F08 (Erros RFC 9457):** `422` mostra `detail`; `429` com `Retry-After: 30` avisa espera; falha de rede exibe alerta recuperável + catálogos fallback.
- **AC-F09 (i18n `PT`/`EN`):** Trocar idioma traduz UI e envia `lang=en`/`lang=pt` à API.
- **AC-F10 (Anti-XSS & Metadados):** `<script>alert(1)</script>` em `recomendacao_extensao` aparece só como texto seguro; `index.html` tem favicon + OG tags; build `< 500 KB` gzip.

---

## 8. Fora de Escopo & Decisões de Borda (Portão Humano 1)
- **Fora de escopo:** Login/autenticação, pagamentos, BD relacional externa obrigatória, libs pesadas de mapas/gráficos, Tour guiado ou Modo Demo com gravações locais.
- **Decisões de borda fixas:**
  1. `data_consulta != hoje` → climatologia histórica 2000–2024 + `is_fallback_weather=true`.
  2. Município incompatível/desconhecido → `422` (`ProblemDetails`), sem fallback silencioso.
  3. Ambiente sem rede ou sem voz no browser → backend usa baseline + síntese local; frontend usa catálogos embutidos, fallback Esri/vetorial e texto limpo do áudio.
