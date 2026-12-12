"""Module 4: Knowledge Chunking & Strategic RAG Synthesis.

Assembles dynamic context blocks from statistical baselines and decision metrics,
prompts LLMs (Gemini / OpenAI) with formal, objective, and culturally grounded agricultural extension instructions
focused on strategic crop planning and capital/resource protection, and provides a resilient deterministic fallback.
"""

import os
import re
import threading
import time
import unicodedata
from collections import OrderedDict
from typing import Dict, Any, Optional, Tuple
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()

try:
    from src.schemas import DecisionEvaluationResult, AdvisoryStatus
    from src.config import (
        GEMINI_API_KEY,
        OPENAI_API_KEY,
        LLM_PROVIDER,
        LLM_MODEL,
        PROVINCES,
        CROP_PROFILES,
    )
except ImportError:
    from schemas import DecisionEvaluationResult, AdvisoryStatus
    from config import (
        GEMINI_API_KEY,
        OPENAI_API_KEY,
        LLM_PROVIDER,
        LLM_MODEL,
        PROVINCES,
        CROP_PROFILES,
    )


class RAGService:
    """Manages context assembly, strategic grounding prompts, and LLM text generation."""

    def __init__(self):
        self.gemini_client = None
        self.openai_client = None
        self._audio_summary_cache: OrderedDict[str, Tuple[str, str, str, int, float]] = OrderedDict()
        self._recommendation_cache: OrderedDict[str, str] = OrderedDict()
        self._cache_lock = threading.Lock()
        self._init_clients()

    def _call_gemini_fast(self, contents: str, timeout_ms: int = 12000) -> Optional[str]:
        """Tries healthy Gemini models in priority order without multi-minute SDK retry loops."""
        if not self.gemini_client:
            return None
        from google.genai import types

        raw_models = [
            "gemini-3.5-flash-lite",
            "gemini-3.6-flash",
            "gemini-3.1-flash-lite",
            "gemini-3.8-flash",
            os.getenv("LLM_MODEL", ""),
        ]
        models_to_try = list(dict.fromkeys(m.strip() for m in raw_models if m and m.strip()))
        cfg = types.GenerateContentConfig(
            http_options=types.HttpOptions(
                timeout=timeout_ms,
                retry_options=types.HttpRetryOptions(attempts=1),
            )
        )
        for model_name in models_to_try:
            try:
                response = self.gemini_client.models.generate_content(
                    model=model_name,
                    contents=contents,
                    config=cfg,
                )
                if response and response.text:
                    return response.text.strip()
            except Exception as e:
                print(f"[!] Tentativa com modelo {model_name} falhou: {e}")
        return None

    @staticmethod
    def build_audio_summary_key(
        provincia: str,
        municipio: Optional[str],
        cultura: str,
        data_consulta: str,
        lang: str = "pt",
    ) -> str:
        """Canonical cache key so Map, Cycle, and Consultation share identical spoken audio."""
        def _norm(val: Optional[str]) -> str:
            text = (val or "").strip().lower()
            text = unicodedata.normalize("NFKD", text).encode("ASCII", "ignore").decode("utf-8")
            return re.sub(r"\s+", " ", text)

        return "|".join([
            _norm(provincia),
            _norm(municipio),
            _norm(cultura),
            (data_consulta or "").strip(),
            (lang or "pt").strip().lower(),
        ])

    @staticmethod
    def _clean_for_speech(text: str) -> str:
        """Strips markdown syntax and normalizes whitespace for natural browser TTS playback."""
        cleaned = re.sub(r"^#{1,6}\s+", "", text, flags=re.MULTILINE)
        cleaned = re.sub(r"\*\*([^*]+)\*\*", r"\1", cleaned)
        cleaned = re.sub(r"\*([^*]+)\*", r"\1", cleaned)
        cleaned = re.sub(r"`([^`]+)`", r"\1", cleaned)
        cleaned = re.sub(r"^\s*[-*+]\s+", "", cleaned, flags=re.MULTILINE)
        cleaned = re.sub(r"\s+", " ", cleaned).strip()
        return cleaned

    def _init_clients(self):
        """Initializes API clients if keys are present in environment."""
        load_dotenv()
        g_key = os.getenv("GEMINI_API_KEY", GEMINI_API_KEY).strip()
        if g_key:
            try:
                from google import genai
                self.gemini_client = genai.Client(api_key=g_key)
            except Exception as e:
                print(f"[!] Aviso ao inicializar Google GenAI: {e}")

        o_key = os.getenv("OPENAI_API_KEY", OPENAI_API_KEY).strip()
        if o_key:
            try:
                from openai import OpenAI
                self.openai_client = OpenAI(api_key=o_key)
            except Exception as e:
                print(f"[!] Aviso ao inicializar OpenAI: {e}")

    def build_context_block(
        self,
        provincia: str,
        cultura: str,
        data_consulta: str,
        eval_result: DecisionEvaluationResult,
    ) -> str:
        """Converts statistical baseline and decision engine results into a structured Markdown chunk."""
        details = eval_result.detalhes_agroclimaticos
        m = eval_result.metricas

        status_verdicts = {
            AdvisoryStatus.FAVORAVEL: "FAVORÁVEL (Condições agroclimáticas estáveis para investimento e sementeira)",
            AdvisoryStatus.AGUARDAR: "AGUARDAR (Aguardar consolidação do solo ou das chuvas antes de semear)",
            AdvisoryStatus.DESFAVORAVEL: "NÃO PLANTAR (Desfavorável / Risco financeiro crítico de perda total de sementes e insumos)",
        }
        verdict_str = status_verdicts.get(eval_result.status, "AGUARDAR")

        try:
            target_dt = datetime.strptime(data_consulta, "%Y-%m-%d")
            ano = target_dt.year
            mes_num = target_dt.month
        except Exception:
            target_dt = datetime.now()
            ano = target_dt.year
            mes_num = target_dt.month

        meses_pt = [
            "", "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
            "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
        ]
        mes_nome_pt = meses_pt[mes_num] if 1 <= mes_num <= 12 else "Novembro"

        crop_info = CROP_PROFILES.get(cultura, CROP_PROFILES.get("Milho", {}))
        depth_cm = crop_info.get("sowing_depth_cm", 5)

        context_lines = [
            f"### CONTEXTO AGROCLIMÁTICO ESTRATÉGICO - PLANALTO CENTRAL DE ANGOLA",
            f"- **Província:** {provincia} (Zona Agroecológica: {PROVINCES.get(provincia, {}).get('agroecological_zone', 'Planalto Central')})",
            f"- **Cultura Avaliada:** {cultura} (Profundidade de sementeira: {depth_cm} cm)",
            f"- **Período de Planeamento:** {mes_nome_pt} de {ano} (Data: {data_consulta}, Semana do ano: {details.get('semana_iso', 'N/A')})",
            "",
            f"#### 1. Referência Histórica Agroclimática (25 Anos de Dados Regionais 2000-2024)",
            f"- Precipitação média histórica do mês: {details.get('chuva_media_mensal_mm', 0):.1f} mm/mês",
            f"- Probabilidade histórica de sementeira viável para a semana: {details.get('prob_sementeira_semanal', 50.0):.1f}%",
            f"- Humidade mediana típica na profundidade da raiz: {details.get('p50_raiz_historico', 0.45):.3f}",
            "",
            f"#### 2. Indicadores Hídricos e Térmicos do Período",
            f"- Chuva de referência recente / esperada: {m.chuva_acumulada_recente_mm:.1f} mm",
            f"- Previsão / média semanal de chuva: {m.previsao_7dias_mm:.1f} mm",
            f"- Temperatura de referência: {details.get('temperatura_max_c', 26):.1f} °C",
            f"- Humidade na zona radicular: {m.humidade_solo_raiz:.3f} (Limiar de segurança hídrica: {details.get('p25_root', 0.35):.3f})",
            "",
            f"#### 3. Avaliação Técnica e de Risco Financeiro do Sistema",
            f"- Veredito: **{verdict_str}**",
            f"- Grau de Certeza Agroclimática: {eval_result.score_confianca}%",
            f"- Indicadores Ativados: {', '.join(eval_result.triggers_ativados) or 'Padrão estável'}",
            f"- Justificações Técnicas e Financeiras:",
        ]

        for just in eval_result.justificacoes_tecnicas:
            context_lines.append(f"  * {just}")

        return "\n".join(context_lines)

    def get_system_prompt(self, lang: str = "pt") -> str:
        """Returns the formal, professional system instructions for the LLM."""
        if lang == "en":
            return (
                "You are an Agronomist and Rural Extension Advisor focused on Crop Season Planning and Financial Resource Protection "
                "for smallholder farmers and cooperatives in Angola's Central Plateau (Huambo, Bié, and Huíla). Your goal is to provide "
                "formal, clear, actionable guidance on agronomic viability and protecting farmer investments (seeds, soil preparation, labor).\n\n"
                "STYLE & CONDUCT GUIDELINES:\n"
                "1. FORMAL & RESPECTFUL TONE: Communicate clearly and professionally without slang or overly colloquial terms.\n"
                "2. NO TECHNICAL/COMPUTATIONAL JARGON: NEVER mention terms such as 'Mann-Kendall', 'SARIMA', 'p-value', 'P25', 'P50', "
                "'GWETROOT', 'GWETTOP', 'API', 'APIs', 'Open-Meteo', 'NASA POWER', 'percentiles', 'algorithm', or 'time series'. "
                "Explain insights using practical field language: soil moisture at root depth, recent rainfall, expected rain, temperature, and rainy vs dry season.\n"
                "3. REQUIRED STRUCTURE:\n"
                "   A) FIRST LINE (Bold uppercase verdict naming crop, province, and Month Year):\n"
                "      - Favorable: '**FAVORABLE: [Month Year] presents favorable conditions for planning and sowing [Crop] in [Province] province.**'\n"
                "      - Wait: '**WAIT: It is recommended to wait before investing in sowing [Crop] in [Province] province for [Month Year].**'\n"
                "      - Unfavorable: '**DO NOT PLANT: [Month Year] is unfavorable for rainfed sowing of [Crop] in [Province] province.**'\n"
                "   B) OBJECTIVE JUSTIFICATIONS (2 to 3 concise points covering root-zone soil moisture, 25-year historical context, and investment risk).\n"
                "   C) PRACTICAL FIELD RECOMMENDATION (sowing depth & hand soil-clod test at 5 cm if favorable; seed storage / soil prep / irrigated plots if dry).\n\n"
                "Write in clear, concise English."
            )
        return (
            "És um Engenheiro Agrónomo e Consultor de Extensão Rural focado em Planeamento de Safra e Proteção de Recursos Financeiros "
            "para agricultores e cooperativas no Planalto Central de Angola (Huambo, Bié e Huíla). O teu objetivo é fornecer "
            "orientações técnicas formais, claras e seguras sobre a viabilidade agronómica e a proteção de recursos "
            "financeiros (compra de sementes, preparação de solo e contratação de mão-de-obra) para a cultura e período consultados.\n\n"
            "DIRETRIZES DE ESTILO E CONDUTA:\n"
            "1. TOM FORMAL E PROFISSIONAL: Comunica de forma polida, objetiva, informativa e profissional. "
            "NÃO utilizes tratamentos informais ou coloquiais, tais como 'irmão', 'meu irmão', 'irmão camponês', 'amigo' ou gírias. "
            "A mensagem deve ser respeitosa, sóbria e focada em orientar a tomada de decisão económica e agronómica.\n"
            "2. ISENÇÃO TOTAL DE JARGÃO TÉCNICO ESTATÍSTICO/COMPUTACIONAL: NUNCA mencione termos como: "
            "'Mann-Kendall', 'SARIMA', 'p-valor', 'P25', 'P50', 'GWETROOT', 'GWETTOP', 'APIs', 'Open-Meteo', 'NASA POWER', "
            "'percentis', 'algoritmo' ou 'série temporal'. Transmita as conclusões através de termos práticos de solo, chuva, "
            "reserva de água na raiz, temperatura e época das chuvas vs cacimbo. Evite também utilizar a palavra 'capital' "
            "(use 'recursos financeiros' ou 'investimento').\n"
            "3. ESTRUTURA OBRIGATÓRIA DA RECOMENDAÇÃO:\n"
            "   A) PRIMEIRA LINHA (Veredito explícito em negrito e maiúsculas mencionando a cultura, província e o mês/ano de planeamento):\n"
            "      - Caso favorável: '**FAVORÁVEL: O período de [Mês de Ano] apresenta condições favoráveis para o planeamento e sementeira de [Cultura] na província do [Província].**'\n"
            "      - Caso de espera: '**AGUARDAR: Recomenda-se aguardar antes de investir na sementeira de [Cultura] na província do [Província] para [Mês de Ano].**'\n"
            "      - Caso desfavorável: '**NÃO PLANTAR: O período de [Mês de Ano] é desfavorável para a sementeira em regime de sequeiro de [Cultura] na província do [Província].**'\n"
            "   B) JUSTIFICAÇÕES OBJETIVAS (2 a 3 pontos diretos):\n"
            "      - Avaliação das reservas hídricas do solo na zona da raiz e chuva esperada para o período.\n"
            "      - Enquadramento agroclimático histórico da época na província.\n"
            "      - Impacto na proteção dos recursos e investimento do agricultor (se é seguro investir em sementes e mão-de-obra ou se há risco financeiro de perda).\n"
            "   C) RECOMENDAÇÃO PRÁTICA:\n"
            "      - Se favorável: Dica prática de campo (profundidade de sementeira e teste do torrão na palma da mão a 5 cm).\n"
            "      - Se desfavorável (ex: Cacimbo / seca): Orientação expressa para proteger os recursos financeiros, guardando as sementes para o início das chuvas regulares (outubro/novembro), "
            "ou canalizar os trabalhos para lavoura, calagem, correção do solo ou agricultura irrigada.\n\n"
            "Apresenta a resposta em língua portuguesa de Angola, com excelente clareza sintática e pontuação correta."
        )

    def generate_recommendation(
        self,
        provincia: str,
        cultura: str,
        data_consulta: str,
        eval_result: DecisionEvaluationResult,
        lang: str = "pt",
    ) -> str:
        """Synthesizes the natural language agricultural advisory using LLM or formal fallback."""
        rec_key = "|".join([
            provincia.strip().lower(),
            cultura.strip().lower(),
            data_consulta.strip(),
            eval_result.status.value,
            str(eval_result.score_confianca),
            f"{eval_result.metricas.humidade_solo_raiz:.2f}",
            (lang or "pt").strip().lower(),
        ])
        with self._cache_lock:
            cached = self._recommendation_cache.get(rec_key)
        if cached is not None:
            return cached

        context_block = self.build_context_block(provincia, cultura, data_consulta, eval_result)
        system_prompt = self.get_system_prompt(lang=lang)

        if lang == "en":
            user_content = (
                f"Based on the consolidated agroclimatic summary below, write the formal agricultural extension advisory for the farmer in English:\n\n"
                f"{context_block}\n\n"
                f"Follow the requested structure strictly, maintain a formal informative tone, and avoid any technical jargon."
            )
        else:
            user_content = (
                f"Com base nas informações agroclimáticas consolidadas abaixo, elabore a recomendação formal de orientação técnica para o agricultor:\n\n"
                f"{context_block}\n\n"
                f"Elabore a resposta mantendo rigorosamente a estrutura solicitada, o tom formal e informativo, e sem qualquer jargão técnico."
            )

        generated = self._call_gemini_fast(f"{system_prompt}\n\n{user_content}")
        if generated:
            with self._cache_lock:
                self._recommendation_cache[rec_key] = generated
            return generated

        if self.openai_client:
            try:
                model_name = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
                chat_completion = self.openai_client.chat.completions.create(
                    model=model_name,
                    messages=[
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_content},
                    ],
                    temperature=0.2,
                )
                text = chat_completion.choices[0].message.content
                if text:
                    cleaned = text.strip()
                    with self._cache_lock:
                        self._recommendation_cache[rec_key] = cleaned
                    return cleaned
            except Exception as e:
                print(f"[!] Erro na chamada à OpenAI ({e}). Utilizando sintetizador formal local...")

        return self._generate_local_agronomist_synthesis(provincia, cultura, data_consulta, eval_result, lang=lang)

    def _generate_local_agronomist_synthesis(
        self,
        provincia: str,
        cultura: str,
        data_consulta: str,
        eval_result: DecisionEvaluationResult,
        lang: str = "pt",
    ) -> str:
        """Formal, objective, and informative agronomic synthesis in Portuguese or English."""
        status = eval_result.status
        m = eval_result.metricas

        try:
            target_dt = datetime.strptime(data_consulta, "%Y-%m-%d")
            ano = target_dt.year
            mes_num = target_dt.month
        except Exception:
            target_dt = datetime.now()
            ano = target_dt.year
            mes_num = target_dt.month

        crop_info = CROP_PROFILES.get(cultura, CROP_PROFILES.get("Milho", {}))
        depth_cm = crop_info.get("sowing_depth_cm", 5)

        if lang == "en":
            months_en = [
                "", "January", "February", "March", "April", "May", "June",
                "July", "August", "September", "October", "November", "December"
            ]
            month_name_en = months_en[mes_num] if 1 <= mes_num <= 12 else "November"
            period_en = f"{month_name_en} {ano}"
            crop_en = CROP_PROFILES.get(cultura, {}).get("name_en", cultura)
            if status == AdvisoryStatus.FAVORAVEL:
                return (
                    f"**FAVORABLE: {period_en} presents favorable conditions for planning and sowing {crop_en} in {provincia} province.**\n\n"
                    f"Historical climate records and current/baseline indicators support agricultural planning:\n\n"
                    f"1. **Adequate soil water availability:** Root-zone soil moisture ({m.humidade_solo_raiz:.2f}) and expected weekly rainfall "
                    f"({m.previsao_7dias_mm:.1f} mm) satisfy germination and early establishment needs for {crop_en}.\n"
                    f"2. **Historical season patterns:** 25-year regional records show this period falls within the regular rainy season, "
                    f"reducing the risk of severe dry-spell losses.\n"
                    f"3. **Investment protection:** Risk of seed loss from early drought is relatively low, supporting field operations.\n\n"
                    f"**Practical field recommendation:** Sow at {depth_cm} cm depth. Before planting, test soil moisture by hand at 5 cm depth: "
                    f"pressed soil should hold a firm clod without crumbling or dripping excess water."
                )
            if status == AdvisoryStatus.AGUARDAR:
                return (
                    f"**WAIT: It is recommended to wait before investing in sowing {crop_en} in {provincia} province for {period_en}.**\n\n"
                    f"Despite initial moisture signals, water reserves still require consolidation to protect farmer investments:\n\n"
                    f"1. **Moisture still building:** Root-zone soil moisture ({m.humidade_solo_raiz:.2f}) or rainfall regularity does not yet "
                    f"provide a reliable safety margin for {crop_en}.\n"
                    f"2. **Replanting protection:** Sowing prematurely could cause costly replanting if a dry spell follows germination.\n\n"
                    f"**Practical field recommendation:** Use this window to complete land preparation, plowing, and ridge alignment. "
                    f"Keep seeds safely stored until steady rainfall moistens the planting layer."
                )
            return (
                f"**UNFAVORABLE: {period_en} is unfavorable for rainfed sowing of {crop_en} in {provincia} province.**\n\n"
                f"Agroclimatic indicators show critical drought risk and high likelihood of crop failure:\n\n"
                f"1. **Severe water deficit (Dry Season):** Soil moisture ({m.humidade_solo_raiz:.2f}) and expected rainfall "
                f"({m.previsao_7dias_mm:.1f} mm) fall critically below biological requirements for {crop_en}.\n"
                f"2. **Financial protection alert:** Rainfed sowing during this period carries very high risk of seed desiccation and severe "
                f"loss of expenditure on seeds, fertilizer, and labor.\n\n"
                f"**Practical field recommendation:** Preserve seeds and financial resources for the start of regular rains (October/November). "
                f"Focus dry-season work on liming, organic matter incorporation, fallow maintenance, or irrigated plots."
            )

        meses_pt = [
            "", "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
            "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
        ]
        mes_nome_pt = meses_pt[mes_num] if 1 <= mes_num <= 12 else "Novembro"
        periodo_str = f"{mes_nome_pt} de {ano}"

        if status == AdvisoryStatus.FAVORAVEL:
            text = (
                f"**FAVORÁVEL: O período de {periodo_str} apresenta condições favoráveis para o planeamento e sementeira de {cultura} na província do {provincia}.**\n\n"
                f"A análise agroclimática histórica e as condições projetadas confirmam um cenário seguro para o investimento agrícola:\n\n"
                f"1. **Disponibilidade hídrica adequada:** As reservas de humidade no solo ({m.humidade_solo_raiz:.2f}) e a precipitação média "
                f"projetada ({m.previsao_7dias_mm:.1f} mm) atendem satisfatoriamente aos requisitos de arranque e germinação da cultura de {cultura}.\n"
                f"2. **Estabilidade histórica da época:** O histórico de 25 anos da região comprova que este período integra a época regular das chuvas, "
                f"proporcionando segurança para a aquisição de sementes e contratação de mão-de-obra sem risco de perdas por seca severa.\n"
                f"3. **Segurança do investimento:** O risco financeiro de perda de sementes por estiagem é baixo, justificando o avanço das operações agrícolas.\n\n"
                f"**Recomendação técnica de campo:** Realize a sementeira a uma profundidade de {depth_cm} cm. Verifique previamente a terra com a mão: "
                f"ao pressionar uma porção de solo recolhida a 5 cm de profundidade, deve formar-se um torrão consistente que não esfarela e sem excesso de água."
            )
        elif status == AdvisoryStatus.AGUARDAR:
            text = (
                f"**AGUARDAR: Recomenda-se aguardar antes de investir na sementeira de {cultura} na província do {provincia} para {periodo_str}.**\n\n"
                f"Apesar de sinais iniciais de humidade, o regime hídrico ainda requer consolidação para proteger o investimento do produtor:\n\n"
                f"1. **Reserva hídrica em consolidação:** O nível de humidade na zona radicular ({m.humidade_solo_raiz:.2f}) ou a regularidade "
                f"das chuvas ainda não oferece a margem de segurança biológica ideal para a cultura de {cultura}.\n"
                f"2. **Proteção contra replante:** Semear precipitadamente neste intervalo pode forçar um replante dispendioso caso ocorra um intervalo seco pós-sementeira.\n\n"
                f"**Recomendação técnica de campo:** Aproveite este período para concluir a preparação do solo, aragem, gradagem e alinhamento das leiras. "
                f"Mantenha as sementes protegidas e aguarde chuvas contínuas que ensopem o solo de forma homogénea."
            )
        else:  # DESFAVORAVEL
            text = (
                f"**NÃO PLANTAR: O período de {periodo_str} é desfavorável para a sementeira em regime de sequeiro de {cultura} na província do {provincia}.**\n\n"
                f"Os dados agroclimáticos indicam elevado risco de insucesso e prejuízo financeiro para o agricultor:\n\n"
                f"1. **Défice hídrico severo (Época Seca / Cacimbo):** A humidade do solo ({m.humidade_solo_raiz:.2f}) e as chuvas esperadas "
                f"({m.previsao_7dias_mm:.1f} mm) estão criticamente abaixo da exigência biológica da cultura de {cultura}.\n"
                f"2. **Alerta de proteção de recursos financeiros:** Semear culturas de sequeiro nesta época aumenta gravemente o risco de dessecação da semente e perda elevada "
                f"do investimento financeiro realizado em sementes, adubos e mão-de-obra contratada.\n\n"
                f"**Recomendação técnica de campo:** Guarde os seus recursos financeiros e estoque de sementes para o início da época das chuvas (outubro/novembro). "
                f"Utilize este período exclusivamente para calagem, incorporação de matéria orgânica, pousio ou produção em parcelas com rega assistida (hortícolas)."
            )

        return text


    def generate_audio_summary(
        self,
        provincia: str,
        cultura: str,
        data_consulta: str,
        eval_result: DecisionEvaluationResult,
        municipio: Optional[str] = None,
        janela_recomendada: Optional[str] = None,
        lang: str = "pt",
    ) -> Tuple[str, str, str]:
        """Generates a single cached spoken-audio summary shared across Map, Cycle, and Consultation."""
        cache_key = self.build_audio_summary_key(
            provincia=provincia,
            municipio=municipio,
            cultura=cultura,
            data_consulta=data_consulta,
            lang=lang,
        )
        now = time.monotonic()
        with self._cache_lock:
            cached = self._audio_summary_cache.get(cache_key)
            if (
                cached is not None
                and cached[2] == eval_result.status.value
                and cached[3] == eval_result.score_confianca
                and (now - cached[4]) < 600.0
            ):
                return cached[0], cached[1], cache_key

        local_label = f"{municipio}, {provincia}" if municipio else provincia
        context_block = self.build_context_block(provincia, cultura, data_consulta, eval_result)
        moisture_pct = round(eval_result.metricas.humidade_solo_raiz * 100)
        window_prefix = "Recommended seasonal window" if lang == "en" else "Janela sazonal recomendada"
        window_line = f"\n- {window_prefix}: {janela_recomendada}" if janela_recomendada else ""

        if lang == "en":
            prompt = (
                "You are writing a short spoken audio briefing to be read aloud by a browser voice synthesizer "
                "for farmers and users with visual or reading difficulties, replacing maps, charts, and color codes.\n"
                "RULES:\n"
                "1. Write 3 to 5 clear, natural spoken sentences (maximum 90 words).\n"
                "2. NO markdown, NO asterisks, NO bullet points, NO headings, NO emojis.\n"
                "3. Write units in full words so speech sounds natural ('millimeters', 'percent', 'out of 100'). "
                f"State root-zone soil moisture as '{moisture_pct} percent' (never as a 0.xx decimal).\n"
                "4. Clearly state: location and crop, the decision (Favorable, Wait, or Do Not Plant) and confidence score, "
                "root-zone moisture and rainfall, the recommended window if provided, and one practical decision-support action.\n"
                "5. Never mention algorithms, APIs, percentiles, or technical terms.\n\n"
                f"LOCATION: {local_label}\n"
                f"{context_block}{window_line}\n\n"
                "Return ONLY the spoken text in clear English."
            )
        else:
            prompt = (
                "Estás a escrever um resumo curto para ser lido em voz alta pelo navegador para agricultores e utilizadores "
                "com dificuldades visuais ou de leitura, substituindo a necessidade de interpretar cores de mapas, gráficos e calendários.\n"
                "REGRAS:\n"
                "1. Escreve de 3 a 5 frases claras e naturais para ouvir (máximo de 90 palavras).\n"
                "2. NÃO uses markdown, asteriscos, listas, títulos nem emojis.\n"
                "3. Escreve unidades por extenso para soar natural na voz ('milímetros', 'por cento', 'em cem'). "
                f"Indica a humidade na zona da raiz como '{moisture_pct} por cento' (nunca em decimal zero vírgula...).\n"
                "4. Diz claramente: local e cultura, a decisão (Favorável, Aguardar ou Não plantar) com o nível de confiança, "
                "a humidade na raiz e a chuva, a janela recomendada se existir, e uma orientação prática para apoiar a decisão.\n"
                "5. Nunca menciones algoritmos, APIs, percentis ou jargão técnico.\n\n"
                f"LOCAL CONSULTADO: {local_label}\n"
                f"{context_block}{window_line}\n\n"
                "Devolve APENAS o texto falado em português claro de Angola."
            )

        spoken_text: Optional[str] = None
        source = "local"

        gemini_raw = self._call_gemini_fast(prompt)
        if gemini_raw:
            spoken_text = self._clean_for_speech(gemini_raw)
            source = "gemini"

        if not spoken_text and self.openai_client:
            try:
                model_name = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
                chat_completion = self.openai_client.chat.completions.create(
                    model=model_name,
                    messages=[{"role": "user", "content": prompt}],
                    temperature=0.2,
                )
                content = chat_completion.choices[0].message.content
                if content:
                    spoken_text = self._clean_for_speech(content)
                    source = "openai"
            except Exception as e:
                print(f"[!] Erro OpenAI áudio resumo: {e}")

        if not spoken_text:
            spoken_text = self._generate_local_audio_summary(
                provincia=provincia,
                municipio=municipio,
                cultura=cultura,
                data_consulta=data_consulta,
                eval_result=eval_result,
                janela_recomendada=janela_recomendada,
                lang=lang,
            )
            source = "local"

        with self._cache_lock:
            if len(self._audio_summary_cache) >= 256:
                self._audio_summary_cache.popitem(last=False)
            self._audio_summary_cache[cache_key] = (
                spoken_text,
                source,
                eval_result.status.value,
                eval_result.score_confianca,
                time.monotonic(),
            )
        return spoken_text, source, cache_key

    def _generate_local_audio_summary(
        self,
        provincia: str,
        municipio: Optional[str],
        cultura: str,
        data_consulta: str,
        eval_result: DecisionEvaluationResult,
        janela_recomendada: Optional[str] = None,
        lang: str = "pt",
    ) -> str:
        """Deterministic plain-speech fallback when external LLM is unavailable."""
        local_label = f"{municipio}, {provincia}" if municipio else provincia
        m = eval_result.metricas
        moisture_pct = round(m.humidade_solo_raiz * 100)
        rain_recent = round(m.chuva_acumulada_recente_mm)
        crop_en = CROP_PROFILES.get(cultura, {}).get("name_en", cultura)

        if lang == "en":
            verdict_map = {
                AdvisoryStatus.FAVORAVEL: "favorable for planting",
                AdvisoryStatus.AGUARDAR: "recommended to wait before planting",
                AdvisoryStatus.DESFAVORAVEL: "unfavorable for rainfed planting",
            }
            action_map = {
                AdvisoryStatus.FAVORAVEL: "You may proceed with field preparation and sowing after checking soil moisture by hand at five centimeters depth.",
                AdvisoryStatus.AGUARDAR: "Keep seeds safely stored and wait for steadier rainfall before investing in sowing.",
                AdvisoryStatus.DESFAVORAVEL: "Protect your seeds and resources until regular rains return, focusing on soil preparation or irrigated plots.",
            }
            window_part = f" The recommended planting window is {janela_recomendada}." if janela_recomendada else ""
            return (
                f"Audio summary for {crop_en} in {local_label} on {data_consulta}. "
                f"Conditions are {verdict_map.get(eval_result.status, 'under review')}, with confidence {eval_result.score_confianca} out of 100. "
                f"Root-zone soil moisture is {moisture_pct} percent and recent rainfall is {rain_recent} millimeters.{window_part} "
                f"{action_map.get(eval_result.status, '')}"
            ).strip()

        verdict_map = {
            AdvisoryStatus.FAVORAVEL: "favoráveis para a sementeira",
            AdvisoryStatus.AGUARDAR: "de espera recomendada antes de semear",
            AdvisoryStatus.DESFAVORAVEL: "desfavoráveis para a sementeira de sequeiro",
        }
        action_map = {
            AdvisoryStatus.FAVORAVEL: "Pode avançar com a sementeira após confirmar com a mão se a terra a cinco centímetros forma um torrão firme.",
            AdvisoryStatus.AGUARDAR: "Guarde as sementes protegidas e aguarde chuvas mais regulares para evitar perda de investimento.",
            AdvisoryStatus.DESFAVORAVEL: "Proteja os recursos financeiros e reserve as sementes para a época regular das chuvas ou parcelas irrigadas.",
        }
        window_part = f" A janela sazonal recomendada vai de {janela_recomendada}." if janela_recomendada else ""
        return (
            f"Resumo em áudio para {cultura} em {local_label}, na data {data_consulta}. "
            f"As condições estão {verdict_map.get(eval_result.status, 'em avaliação')}, com nível de confiança de {eval_result.score_confianca} em cem. "
            f"A humidade na zona da raiz está em {moisture_pct} por cento e a chuva recente acumulada é de {rain_recent} milímetros.{window_part} "
            f"{action_map.get(eval_result.status, '')}"
        ).strip()


_rag_service_instance: Optional[RAGService] = None


def get_rag_service() -> RAGService:
    global _rag_service_instance
    if _rag_service_instance is None:
        _rag_service_instance = RAGService()
    return _rag_service_instance
