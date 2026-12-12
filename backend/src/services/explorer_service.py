from concurrent.futures import ThreadPoolExecutor
from datetime import date

from ..domain import catalog
from ..domain.models import ConsultaRequest
from ..infrastructure.baseline_store import get_store
from . import advisory_service, decision_service

MAX_WORKERS = 8
WINDOW_FRACTION = 0.6
FALLBACK_WINDOW = (45, 49)

_MONTHS = {
    "pt": ("janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto",
           "setembro", "outubro", "novembro", "dezembro"),
    "en": ("January", "February", "March", "April", "May", "June", "July", "August",
           "September", "October", "November", "December"),
}

_TEXT = {
    "pt": {
        "janela": "Melhor janela de sementeira: semanas {inicio} a {fim} (de {data_inicio} a {data_fim}), com maior probabilidade na semana {pico}.",
        "frequencia": "{eventos} de {epocas} épocas",
        "data": "{dia} de {mes}",
    },
    "en": {
        "janela": "Best sowing window: weeks {inicio} to {fim} ({data_inicio} to {data_fim}), most likely in week {pico}.",
        "frequencia": "{eventos} of {epocas} seasons",
        "data": "{mes} {dia}",
    },
}


def capital(provincia: str) -> str:
    return catalog.municipios_da_provincia(provincia)[0][0]


def _evaluation_dict(evaluation) -> dict:
    return {
        "status": evaluation.status,
        "score_confianca": evaluation.score_confianca,
        "metricas": evaluation.metricas.model_dump(),
        "is_fallback_weather": evaluation.is_fallback_weather,
    }


def _evaluate_point(args) -> dict:
    nome, provincia, lat, lon, cultura, data_consulta, lang = args
    request = ConsultaRequest(
        provincia=provincia, municipio=nome, cultura=cultura, data_consulta=data_consulta.isoformat(), lang=lang,
    )
    return {"municipio": nome, "provincia": provincia, "latitude": lat, "longitude": lon,
            **_evaluation_dict(advisory_service.evaluate_current(request))}


def map_overview(cultura: str, data_consulta: date, provincia: str | None, lang: str) -> dict:
    capitals = [m for p in catalog.PROVINCIAS for m in catalog.municipios_da_provincia(p) if m[0] == capital(p)]
    selected = catalog.municipios_da_provincia(provincia)
    jobs = [(*m, cultura, data_consulta, lang) for m in capitals + selected]
    with ThreadPoolExecutor(max_workers=min(MAX_WORKERS, len(jobs))) as pool:
        results = list(pool.map(_evaluate_point, jobs))

    provincias = []
    for entry in results[:len(capitals)]:
        provincias.append({
            "provincia": entry["provincia"],
            "municipio_referencia": entry["municipio"],
            "latitude": entry["latitude"],
            "longitude": entry["longitude"],
            "status": entry["status"],
            "score_confianca": entry["score_confianca"],
            "metricas": entry["metricas"],
            "is_fallback_weather": entry["is_fallback_weather"],
        })
    municipios = results[len(capitals):]
    return {
        "cultura": cultura,
        "data_consulta": data_consulta.isoformat(),
        "provincia_selecionada": provincia,
        "content_language": lang,
        "is_fallback_weather": all(item["is_fallback_weather"] for item in results),
        "provincias": provincias,
        "municipios": municipios,
        "total_municipios": len(municipios),
    }


def _week_date(year: int, week: int, lang: str) -> tuple[str, str]:
    while week > 52:
        week -= 52
        year += 1
    day = date.fromisocalendar(year, week, 1)
    label = _TEXT[lang]["data"].format(dia=day.day, mes=_MONTHS[lang][day.month - 1])
    return day.isoformat(), label


def _recommended_window(provincia: str, year: int, lang: str) -> dict:
    curve = get_store().week_curve(provincia)
    values = [week.probabilidade_sementeira_pct for week in curve]
    peak_value = max(values)
    if peak_value <= 0:
        start, end, peak = FALLBACK_WINDOW[0], FALLBACK_WINDOW[1], FALLBACK_WINDOW[0] + 2
    else:
        peak_index = values.index(peak_value)
        threshold = peak_value * WINDOW_FRACTION
        before = 0
        while before < 51 and values[(peak_index - before - 1) % 52] >= threshold:
            before += 1
        after = 0
        while after + before < 51 and values[(peak_index + after + 1) % 52] >= threshold:
            after += 1
        peak = peak_index + 1
        start = peak - before
        end = peak + after
        if start < 1:
            start += 52
            end += 52
            peak += 52

    start_iso, start_label = _week_date(year, start, lang)
    end_iso, end_label = _week_date(year, end, lang)
    wrap = lambda week: (week - 1) % 52 + 1
    return {
        "semana_inicio": wrap(start),
        "semana_fim": wrap(end),
        "semana_pico": wrap(peak),
        "probabilidade_pico_pct": round(peak_value),
        "data_inicio": start_iso,
        "data_fim": end_iso,
        "descricao": _TEXT[lang]["janela"].format(
            inicio=wrap(start), fim=wrap(end), pico=wrap(peak), data_inicio=start_label, data_fim=end_label,
        ),
    }


def _level(value: float, peak: float) -> str:
    if peak <= 0:
        return "low"
    ratio = value / peak
    if ratio >= 0.66:
        return "high"
    if ratio >= 0.33:
        return "medium"
    return "low"


def _annual_cycle(provincia: str) -> list[dict]:
    curve = get_store().week_curve(provincia)
    peak = max(week.probabilidade_sementeira_pct for week in curve)
    return [
        {
            "semana": week.week,
            "probabilidade_sementeira_pct": round(week.probabilidade_sementeira_pct, 1),
            "humidade_solo_raiz_pct": round(week.humidade_raiz_mediana * 100),
            "nivel": _level(week.probabilidade_sementeira_pct, peak),
        }
        for week in curve
    ]


def _monthly_cycle(request: ConsultaRequest) -> list[dict]:
    months = get_store().month_curve(request.provincia)
    cycle = []
    for clim in months:
        monthly = request.model_copy(update={"data_consulta": date(request.data_consulta.year, clim.month, 15)})
        evaluation = decision_service.evaluate(monthly)
        cycle.append({
            "mes": clim.month,
            "nome": _MONTHS[request.lang][clim.month - 1],
            "chuva_media_mm": round(clim.chuva_mm, 1),
            "probabilidade_dia_chuvoso_pct": round(clim.prob_dia_chuvoso_pct, 1),
            "humidade_solo_raiz_pct": round(clim.humidade_raiz_p50 * 100),
            "temperatura_media_c": round(clim.temperatura_media_c, 1),
            "status": evaluation.status,
            "score_confianca": evaluation.score_confianca,
        })
    return cycle


def _false_start(provincia: str, lang: str) -> dict:
    info = catalog.FALSA_PARTIDA_NOV[provincia]
    low, high = info["ic90_pct"]
    pct = info["probabilidade_pct"]
    return {
        "probabilidade_pct": pct,
        "ic90_pct": [low, high],
        "eventos": info["eventos"],
        "epocas": info["epocas"],
        "frequencia_historica": _TEXT[lang]["frequencia"].format(eventos=info["eventos"], epocas=info["epocas"]),
        "nivel": "high" if pct >= 30 else "medium" if pct >= 10 else "low",
    }


def optimal_planting(request: ConsultaRequest) -> dict:
    evaluation = advisory_service.evaluate_current(request)
    return {
        "provincia": request.provincia,
        "municipio": request.municipio,
        "cultura": request.cultura,
        "data_consulta": request.data_consulta.isoformat(),
        "content_language": request.lang,
        "semana_atual": min(52, request.data_consulta.isocalendar().week),
        "janela_recomendada": _recommended_window(request.provincia, request.data_consulta.year, request.lang),
        "ciclo_anual_52s": _annual_cycle(request.provincia),
        "ciclo_mensal_12m": _monthly_cycle(request),
        "risco_falsa_partida": _false_start(request.provincia, request.lang),
        "avaliacao_atual": {"evaluation_id": evaluation.evaluation_id, **_evaluation_dict(evaluation)},
    }
