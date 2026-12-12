import calendar

from ..domain import catalog
from ..domain.models import ConsultaRequest, EvaluationResult, Metricas
from ..infrastructure.baseline_store import BaselineStore, get_store

FAVORAVEL = "FAVORAVEL"
AGUARDAR = "AGUARDAR"
DESFAVORAVEL = "DESFAVORAVEL"

CACIMBO = frozenset({5, 6, 7, 8})
TRANSICAO = frozenset({9, 10})
CHUVOSA = frozenset({11, 12, 1, 2, 3, 4})

CHUVA_CACIMBO_SEVERA_MM = 10.0
HUMIDADE_CACIMBO_SEVERA = 0.22
HUMIDADE_MINIMA = 0.25
RISCO_FALSA_PARTIDA_ALERTA_PCT = 20

_TEXT = {
    "pt": {
        "cacimbo_severo": "Estamos no período seco (cacimbo): a chuva esperada para o mês é de cerca de {chuva} mm e o solo tem pouca água.",
        "cacimbo_parcial": "Estamos no período seco (cacimbo), mas o solo ainda guarda alguma água ({hum} por cento).",
        "transicao": "Estamos na transição para a época das chuvas: a chuva ainda é irregular, convém esperar pelo início firme.",
        "chuva_insuficiente": "A chuva esperada para o mês (cerca de {chuva} mm) ainda não chega para {cultura}.",
        "humidade_parcial": "A água no solo ({hum} por cento) ainda é parcial para sementeira segura.",
        "favoravel": "Chuva esperada de cerca de {chuva} mm no mês e solo com {hum} por cento de água: boas condições para {cultura}.",
        "falsa_partida": "Atenção ao risco de falsa partida das chuvas: em {eventos} de {epocas} épocas houve chuva inicial seguida de paragem.",
    },
    "en": {
        "cacimbo_severo": "It is the dry season (cacimbo): expected rainfall this month is about {chuva} mm and the soil holds little water.",
        "cacimbo_parcial": "It is the dry season (cacimbo), but the soil still holds some water ({hum} percent).",
        "transicao": "The season is changing towards the rains: rainfall is still irregular, so it is wise to wait for a firm start.",
        "chuva_insuficiente": "Expected rainfall this month (about {chuva} mm) is not yet enough for {cultura}.",
        "humidade_parcial": "Soil water ({hum} percent) is still partial for safe sowing.",
        "favoravel": "Expected rainfall of about {chuva} mm this month and {hum} percent soil water: good conditions for {cultura}.",
        "falsa_partida": "Beware of a false start of the rains: in {eventos} of {epocas} seasons early rain was followed by a dry spell.",
    },
}


def _clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def _metricas(chuva_mm: float, humidade: float, dias: int) -> Metricas:
    diaria = chuva_mm / dias
    return Metricas(
        chuva_acumulada_recente_mm=round(diaria * 3.5, 1),
        humidade_solo_raiz=round(humidade, 2),
        previsao_7dias_mm=round(diaria * 7, 1),
    )


def _falsa_partida_pct(provincia: str, month: int) -> int:
    if month not in (10, 11, 12):
        return 0
    return catalog.FALSA_PARTIDA_NOV[provincia]["probabilidade_pct"]


def evaluate(request: ConsultaRequest, store: BaselineStore | None = None) -> EvaluationResult:
    store = store or get_store()
    data = request.data_consulta
    month = data.month
    clim = store.month(request.provincia, month)
    chuva, humidade = clim.chuva_mm, clim.humidade_raiz_p50
    dias = calendar.monthrange(data.year, month)[1]
    chuva_min = catalog.CULTURA_CHUVA_MIN_MM[request.cultura]
    texts = _TEXT[request.lang]
    cultura = catalog.CULTURA_NOMES[request.cultura][request.lang]
    fmt = {"chuva": round(chuva), "hum": round(humidade * 100), "cultura": cultura}
    triggers: list[str] = []
    justificacoes: list[str] = []

    if month in CACIMBO:
        triggers.append("CACIMBO")
        if chuva < CHUVA_CACIMBO_SEVERA_MM or humidade <= HUMIDADE_CACIMBO_SEVERA:
            status = DESFAVORAVEL
            triggers.append("DEFICE_HIDRICO_SEVERO")
            justificacoes.append(texts["cacimbo_severo"].format(**fmt))
            score = 85 + round(max(0.0, HUMIDADE_CACIMBO_SEVERA - humidade) * 20)
        else:
            status = AGUARDAR
            triggers.append("HUMIDADE_PARCIAL")
            justificacoes.append(texts["cacimbo_parcial"].format(**fmt))
            score = 50
    elif month in TRANSICAO:
        status = AGUARDAR
        triggers.append("TRANSICAO_ESTACAO")
        justificacoes.append(texts["transicao"].format(**fmt))
        score = 45 + round(_clamp(chuva / chuva_min, 0, 1) * 15)
    else:
        ratio = chuva / chuva_min
        if ratio >= 1 and humidade >= HUMIDADE_MINIMA:
            status = FAVORAVEL
            triggers += ["CHUVA_SUFICIENTE", "HUMIDADE_ADEQUADA"]
            justificacoes.append(texts["favoravel"].format(**fmt))
            falsa = _falsa_partida_pct(request.provincia, month)
            score = (
                55
                + _clamp(ratio - 1, 0, 1) * 20
                + _clamp((humidade - HUMIDADE_MINIMA) / 0.35, 0, 1) * 15
                - falsa * 0.25
            )
            if falsa >= RISCO_FALSA_PARTIDA_ALERTA_PCT:
                info = catalog.FALSA_PARTIDA_NOV[request.provincia]
                triggers.append("RISCO_FALSA_PARTIDA")
                justificacoes.append(texts["falsa_partida"].format(eventos=info["eventos"], epocas=info["epocas"]))
        else:
            status = AGUARDAR
            if ratio < 1:
                triggers.append("CHUVA_INSUFICIENTE")
                justificacoes.append(texts["chuva_insuficiente"].format(**fmt))
            if humidade < HUMIDADE_MINIMA:
                triggers.append("HUMIDADE_PARCIAL")
                justificacoes.append(texts["humidade_parcial"].format(**fmt))
            score = 45 + round(_clamp(ratio, 0, 1) * 15)

    return EvaluationResult(
        status=status,
        score_confianca=int(_clamp(round(score), 0, 100)),
        metricas=_metricas(chuva, humidade, dias),
        triggers_ativados=tuple(triggers),
        justificacoes_tecnicas=tuple(justificacoes),
        is_fallback_weather=True,
        content_language=request.lang,
    )
