from datetime import date

from fastapi import APIRouter, Query

from ..domain import catalog
from ..domain.models import ConsultaRequest, paginate
from ..infrastructure.baseline_store import get_store
from ..services import decision_service
from .errors import ApiError

health_router = APIRouter()
api_router = APIRouter(prefix="/api/v1")


def _lang_or_422(value: str) -> str:
    lang = catalog.canonical_lang(value)
    if lang is None:
        raise ApiError(422, "lang: Idioma inválido. Use pt ou en.")
    return lang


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
    return decision_service.evaluate(body).model_dump(mode="json")
