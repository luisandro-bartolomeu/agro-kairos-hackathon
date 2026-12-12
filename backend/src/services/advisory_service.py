import os
import re
import uuid

import requests

from ..domain import catalog
from ..domain.models import ConsultaRequest, EvaluationResult, Metricas
from ..infrastructure.logging_utils import log_event
from . import decision_service, weather_service
from .weather_service import TtlLruCache

LLM_TIMEOUT_SECONDS = 12
LLM_MAX_CHARS = 1200
GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
OPENAI_URL = "https://api.openai.com/v1/chat/completions"

FORBIDDEN_PATTERNS = tuple(
    re.compile(pattern, flags)
    for pattern, flags in (
        (r"mann[\s-]*kendall", re.IGNORECASE),
        (r"\bsarima\b", re.IGNORECASE),
        (r"\bp[\s-]*(valor|value)\b", re.IGNORECASE),
        (r"\bP(25|50|75)\b", re.IGNORECASE),
        (r"gwet(root|top)", re.IGNORECASE),
        (r"nasa\s*power", re.IGNORECASE),
        (r"open[\s-]*meteo", re.IGNORECASE),
        (r"\bAPI\b", 0),
        (r"\birm[aã]os?\b", re.IGNORECASE),
        (r"\bamig[oa]s?\b", re.IGNORECASE),
        (r"\bfriends?\b", re.IGNORECASE),
        (r"100\s*%", 0),
    )
)

_MARKDOWN = re.compile(r"(\*\*|__|\*|`|#+|^\s*[-•>]\s+|\[|\])", re.MULTILINE)
_DECIMAL = re.compile(r"\b0[.,](\d+)\b")
_SPACES = re.compile(r"\s+")

_MONTHS = {
    "pt": ("janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto",
           "setembro", "outubro", "novembro", "dezembro"),
    "en": ("January", "February", "March", "April", "May", "June", "July", "August",
           "September", "October", "November", "December"),
}

_TEXT = {
    "pt": {
        "estado": {
            "FAVORAVEL": "favorável",
            "AGUARDAR": "de esperar",
            "DESFAVORAVEL": "desfavorável",
        },
        "acao": {
            "FAVORAVEL": "Pode avançar com a sementeira de {cultura}. Prepare o terreno e a semente e semeie depois de uma boa chuva, com o solo húmido.",
            "AGUARDAR": "Aguarde antes de semear {cultura}. Prepare o terreno e a semente e volte a consultar dentro de uma semana.",
            "DESFAVORAVEL": "Não semeie {cultura} agora. Aproveite este tempo para limpar e preparar o terreno e guardar semente para a época das chuvas.",
        },
        "faseada": "Para reduzir o risco, semeie por fases e guarde parte da semente para voltar a semear se a chuva parar.",
        "abertura": "Recomendação para {municipio}, {provincia}, em {data}:",
        "confianca": "Confiança da avaliação: {score} em 100.",
        "audio": "{municipio}, {provincia}, {data}. Para {cultura}, a avaliação é {estado}, com confiança de {score} em 100. A água no solo está em {hum} por cento e esperam-se cerca de {prev} milímetros de chuva nos próximos sete dias. {acao}",
        "clima_vivo": "A avaliação usa as condições meteorológicas mais recentes.",
        "clima_historico": "A avaliação usa a média histórica de 2000 a 2024 para esta altura do ano.",
        "data": "{dia} de {mes} de {ano}",
    },
    "en": {
        "estado": {
            "FAVORAVEL": "favourable",
            "AGUARDAR": "to wait",
            "DESFAVORAVEL": "unfavourable",
        },
        "acao": {
            "FAVORAVEL": "You can go ahead and sow {cultura}. Prepare the field and the seed and sow after a good rain, with moist soil.",
            "AGUARDAR": "Wait before sowing {cultura}. Prepare the field and the seed and check again in one week.",
            "DESFAVORAVEL": "Do not sow {cultura} now. Use this time to clear and prepare the field and keep seed for the rainy season.",
        },
        "faseada": "To reduce the risk, sow in stages and keep part of the seed to sow again if the rain stops.",
        "abertura": "Recommendation for {municipio}, {provincia}, on {data}:",
        "confianca": "Assessment confidence: {score} out of 100.",
        "audio": "{municipio}, {provincia}, {data}. For {cultura}, the assessment is {estado}, with a confidence of {score} out of 100. Soil water is at {hum} percent and about {prev} millimetres of rain are expected in the next seven days. {acao}",
        "clima_vivo": "The assessment uses the most recent weather conditions.",
        "clima_historico": "The assessment uses the 2000 to 2024 historical average for this time of year.",
        "data": "{mes} {dia}, {ano}",
    },
}

_advisory_cache = TtlLruCache()
_audio_cache = TtlLruCache()


def cache_key(request: ConsultaRequest) -> str:
    parts = (request.provincia, request.municipio, request.cultura)
    normalized = [catalog.normalize(part) for part in parts]
    return "|".join([*normalized, request.data_consulta.isoformat(), request.lang])


def clean_text(text: str) -> str:
    text = _MARKDOWN.sub(" ", str(text))
    return _SPACES.sub(" ", text).strip()


def is_clean(text: str) -> bool:
    return not any(pattern.search(text) for pattern in FORBIDDEN_PATTERNS)


def _audio_safe(text: str) -> str:
    text = clean_text(text)
    return _DECIMAL.sub(lambda match: str(round(float("0." + match.group(1)) * 100)), text)


def evaluate_current(request: ConsultaRequest) -> EvaluationResult:
    base = decision_service.evaluate(request)
    snapshot = weather_service.get_recent_weather(request)
    if snapshot is None:
        return base
    metricas = Metricas(
        chuva_acumulada_recente_mm=snapshot.chuva_recente_mm,
        humidade_solo_raiz=base.metricas.humidade_solo_raiz,
        previsao_7dias_mm=snapshot.previsao_7dias_mm,
    )
    return base.model_copy(update={"metricas": metricas, "is_fallback_weather": False})


def _format_date(request: ConsultaRequest) -> str:
    day = request.data_consulta
    month = _MONTHS[request.lang][day.month - 1]
    return _TEXT[request.lang]["data"].format(dia=day.day, mes=month, ano=day.year)


def _names(request: ConsultaRequest) -> dict:
    return {
        "municipio": request.municipio,
        "provincia": request.provincia,
        "cultura": catalog.CULTURA_NOMES[request.cultura][request.lang],
        "data": _format_date(request),
    }


def _action(request: ConsultaRequest, evaluation: EvaluationResult) -> str:
    texts = _TEXT[request.lang]
    action = texts["acao"][evaluation.status].format(**_names(request))
    if "RISCO_FALSA_PARTIDA" in evaluation.triggers_ativados:
        action = f"{action} {texts['faseada']}"
    return action


def _local_recommendation(request: ConsultaRequest, evaluation: EvaluationResult) -> str:
    texts = _TEXT[request.lang]
    names = _names(request)
    clima = texts["clima_historico"] if evaluation.is_fallback_weather else texts["clima_vivo"]
    parts = [
        texts["abertura"].format(**names),
        *evaluation.justificacoes_tecnicas,
        _action(request, evaluation),
        clima,
        texts["confianca"].format(score=evaluation.score_confianca),
    ]
    return clean_text(" ".join(parts))


def _local_audio(request: ConsultaRequest, evaluation: EvaluationResult) -> str:
    texts = _TEXT[request.lang]
    return _audio_safe(texts["audio"].format(
        **_names(request),
        estado=texts["estado"][evaluation.status],
        score=evaluation.score_confianca,
        hum=round(evaluation.metricas.humidade_solo_raiz * 100),
        prev=round(evaluation.metricas.previsao_7dias_mm),
        acao=_action(request, evaluation),
    ))


def _prompt(request: ConsultaRequest, evaluation: EvaluationResult, audio: bool) -> str:
    names = _names(request)
    language = "português europeu formal e simples" if request.lang == "pt" else "plain, formal English"
    estado = _TEXT[request.lang]["estado"][evaluation.status]
    formato = (
        "Escreve no máximo 4 frases curtas para serem lidas em voz alta; humidade em por cento, sem números decimais."
        if audio
        else "Escreve um parágrafo de recomendação de extensão rural com no máximo 6 frases."
    )
    return (
        f"És um técnico de extensão agrícola em Angola. Responde apenas em {language}, em texto corrido, "
        f"sem Markdown, sem listas e sem termos técnicos de estatística ou nomes de fontes de dados. "
        f"Não uses as palavras 'API', 'amigo' ou 'irmão' e nunca prometas certezas absolutas. {formato}\n"
        f"Mantém exatamente este veredicto, sem o alterar: {estado} (confiança {evaluation.score_confianca} em 100).\n"
        f"Local: {names['municipio']}, {names['provincia']}. Cultura: {names['cultura']}. Data: {names['data']}.\n"
        f"Água no solo: {round(evaluation.metricas.humidade_solo_raiz * 100)} por cento. "
        f"Chuva prevista para 7 dias: {round(evaluation.metricas.previsao_7dias_mm)} mm.\n"
        f"Factos: {' '.join(evaluation.justificacoes_tecnicas)}\n"
        f"Ação recomendada: {_action(request, evaluation)}"
    )


def _call_gemini(key: str, prompt: str) -> str:
    model = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
    response = requests.post(
        GEMINI_URL.format(model=model),
        headers={"x-goog-api-key": key, "Content-Type": "application/json"},
        json={"contents": [{"parts": [{"text": prompt}]}], "generationConfig": {"temperature": 0.2}},
        timeout=LLM_TIMEOUT_SECONDS,
    )
    response.raise_for_status()
    return response.json()["candidates"][0]["content"]["parts"][0]["text"]


def _call_openai(key: str, prompt: str) -> str:
    response = requests.post(
        OPENAI_URL,
        headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
        json={
            "model": os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
            "temperature": 0.2,
            "messages": [{"role": "user", "content": prompt}],
        },
        timeout=LLM_TIMEOUT_SECONDS,
    )
    response.raise_for_status()
    return response.json()["choices"][0]["message"]["content"]


def _llm(prompt: str) -> tuple[str, str] | None:
    if weather_service.offline_mode():
        return None
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()
    openai_key = os.getenv("OPENAI_API_KEY", "").strip()
    if gemini_key:
        provider, call, key = "gemini", _call_gemini, gemini_key
    elif openai_key:
        provider, call, key = "openai", _call_openai, openai_key
    else:
        return None
    try:
        raw = call(key, prompt)
    except (requests.RequestException, KeyError, IndexError, TypeError, ValueError) as exc:
        log_event("llm_fallback", level="warning", provider=provider, error_type=type(exc).__name__)
        return None
    text = clean_text(raw)[:LLM_MAX_CHARS].strip()
    if len(text) < 20 or not is_clean(text):
        log_event("llm_rejected", level="warning", provider=provider)
        return None
    return text, provider


def _cached_text(cache: TtlLruCache, key: str, evaluation: EvaluationResult, build) -> tuple[str, str]:
    signature = (evaluation.status, evaluation.score_confianca)
    entry = cache.get(key)
    if entry is not None and entry[0] == signature:
        return entry[1], entry[2]
    text, source = build()
    cache.set(key, (signature, text, source))
    return text, source


def advisory(request: ConsultaRequest) -> dict:
    evaluation = evaluate_current(request)

    def build():
        generated = _llm(_prompt(request, evaluation, audio=False))
        return generated if generated else (_local_recommendation(request, evaluation), "local")

    text, source = _cached_text(_advisory_cache, cache_key(request), evaluation, build)
    return {
        "advisory_id": str(uuid.uuid4()),
        "status": evaluation.status,
        "score_confianca": evaluation.score_confianca,
        "metricas": evaluation.metricas.model_dump(),
        "recomendacao_extensao": text,
        "is_fallback_weather": evaluation.is_fallback_weather,
        "fonte_sintese": source,
        "content_language": request.lang,
    }


def audio_summary(request: ConsultaRequest) -> dict:
    evaluation = evaluate_current(request)
    key = cache_key(request)

    def build():
        generated = _llm(_prompt(request, evaluation, audio=True))
        if generated:
            return _audio_safe(generated[0]), generated[1]
        return _local_audio(request, evaluation), "local"

    text, source = _cached_text(_audio_cache, key, evaluation, build)
    return {
        "resumo_audio": text,
        "status": evaluation.status,
        "score_confianca": evaluation.score_confianca,
        "provincia": request.provincia,
        "municipio": request.municipio,
        "cultura": request.cultura,
        "data_consulta": request.data_consulta.isoformat(),
        "content_language": request.lang,
        "fonte_sintese": source,
        "cache_key": key,
    }
