from datetime import date

from fastapi import APIRouter, Query
from pydantic import ValidationError

from ..domain import catalog
from ..domain.models import ConsultaRequest, paginate
from ..infrastructure.baseline_store import get_store
from ..services import advisory_service, explorer_service
from .errors import ApiError

health_router = APIRouter()
api_router = APIRouter(prefix="/api/v1")


def _lang_or_422(value: str) -> str:
    lang = catalog.canonical_lang(value)
    if lang is None:
        raise ApiError(422, "lang: Idioma inválido. Use pt ou en.")
    return lang


def _validation_detail(exc: ValidationError) -> str:
    parts = []
    for error in exc.errors():
        field = ".".join(str(item) for item in error.get("loc", ()))
        if str(error.get("type", "")).startswith("date"):
            message = "data inválida; use o formato AAAA-MM-DD com um dia existente"
        else:
            message = str(error.get("msg", "valor inválido")).removeprefix("Value error, ")
        parts.append(f"{field}: {message}" if field else message)
    return "; ".join(parts)


def _consulta(**fields) -> ConsultaRequest:
    try:
        return ConsultaRequest(**fields)
    except ValidationError as exc:
        raise ApiError(422, _validation_detail(exc)) from None


def _capital_of(provincia: str) -> str:
    return explorer_service.capital(catalog.canonical_provincia(provincia) or catalog.PROVINCIAS[0])


@health_router.get("/health")
def health() -> dict:
    store = get_store()
    return {
        "status": "healthy",
        "baseline_ready": store.baseline_ready,
        "provincias_ativas": list(store.provincias_ativas),
        "culturas_ativas": list(catalog.CULTURAS),
        "data_servidor": date.today().isoformat(),
    }


@api_router.get("/provinces")
def provinces(page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100)) -> dict:
    items = [
        {"nome": nome, "total_municipios": len(catalog.municipios_da_provincia(nome))}
        for nome in catalog.PROVINCIAS
    ]
    return paginate(items, page, page_size).model_dump()


@api_router.get("/crops")
def crops(
    lang: str = "pt",
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
) -> dict:
    language = _lang_or_422(lang)
    items = [{"id": cultura, "nome": catalog.CULTURA_NOMES[cultura][language]} for cultura in catalog.CULTURAS]
    return paginate(items, page, page_size).model_dump()


@api_router.get("/municipalities")
def municipalities(
    provincia: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
) -> dict:
    canonical = None
    if provincia is not None:
        canonical = catalog.canonical_provincia(provincia)
        if canonical is None:
            raise ApiError(422, "provincia: Província desconhecida. Use Huambo, Bié ou Huíla.")
    items = [
        {"nome": nome, "provincia": prov, "latitude": lat, "longitude": lon}
        for nome, prov, lat, lon in catalog.municipios_da_provincia(canonical)
    ]
    return paginate(items, page, page_size).model_dump()


@api_router.post("/evaluate")
def evaluate(body: ConsultaRequest) -> dict:
    return advisory_service.evaluate_current(body).model_dump(mode="json")


@api_router.post("/advisory")
def advisory(body: ConsultaRequest) -> dict:
    return advisory_service.advisory(body)


@api_router.post("/audio-summary")
def audio_summary(body: ConsultaRequest) -> dict:
    return advisory_service.audio_summary(body)


@api_router.get("/map-overview")
def map_overview(
    cultura: str,
    data_consulta: str | None = None,
    provincia: str = "Huambo",
    lang: str = "pt",
) -> dict:
    consulta = _consulta(
        provincia=provincia,
        municipio=_capital_of(provincia),
        cultura=cultura,
        data_consulta=data_consulta or date.today().isoformat(),
        lang=lang,
    )
    return explorer_service.map_overview(consulta.cultura, consulta.data_consulta, consulta.provincia, consulta.lang)


@api_router.get("/optimal-planting")
def optimal_planting(
    provincia: str,
    cultura: str,
    municipio: str | None = None,
    data_consulta: str | None = None,
    lang: str = "pt",
) -> dict:
    consulta = _consulta(
        provincia=provincia,
        municipio=municipio or _capital_of(provincia),
        cultura=cultura,
        data_consulta=data_consulta or date.today().isoformat(),
        lang=lang,
    )
    return explorer_service.optimal_planting(consulta)
