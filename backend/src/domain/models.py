import re
import uuid
from datetime import date

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from . import catalog

_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


class ConsultaRequest(BaseModel):
    model_config = ConfigDict(frozen=True)

    provincia: str = Field(min_length=1, max_length=64)
    municipio: str = Field(min_length=1, max_length=64)
    cultura: str = Field(min_length=1, max_length=64)
    data_consulta: date
    lang: str = Field(default="pt", max_length=16)

    @field_validator("provincia")
    @classmethod
    def _provincia(cls, value: str) -> str:
        canonical = catalog.canonical_provincia(value)
        if canonical is None:
            raise ValueError("Província desconhecida. Use Huambo, Bié ou Huíla.")
        return canonical

    @field_validator("cultura")
    @classmethod
    def _cultura(cls, value: str) -> str:
        canonical = catalog.canonical_cultura(value)
        if canonical is None:
            raise ValueError("Cultura desconhecida. Use Milho, Feijão, Soja, Mandioca ou Arroz.")
        return canonical

    @field_validator("municipio")
    @classmethod
    def _municipio(cls, value: str) -> str:
        found = catalog.canonical_municipio(value)
        if found is None:
            raise ValueError("Município desconhecido no Planalto Central.")
        return found[0]

    @field_validator("data_consulta", mode="before")
    @classmethod
    def _data(cls, value):
        if not isinstance(value, str) or not _DATE_RE.match(value.strip()):
            raise ValueError("Data inválida. Use o formato AAAA-MM-DD.")
        return value.strip()

    @field_validator("lang")
    @classmethod
    def _lang(cls, value: str) -> str:
        canonical = catalog.canonical_lang(value)
        if canonical is None:
            raise ValueError("Idioma inválido. Use pt ou en.")
        return canonical

    @model_validator(mode="after")
    def _municipio_pertence_a_provincia(self):
        found = catalog.canonical_municipio(self.municipio)
        if found is None or found[1] != self.provincia:
            raise ValueError("O município não pertence à província indicada.")
        return self


class Metricas(BaseModel):
    model_config = ConfigDict(frozen=True)

    chuva_acumulada_recente_mm: float
    humidade_solo_raiz: float
    previsao_7dias_mm: float


class EvaluationResult(BaseModel):
    model_config = ConfigDict(frozen=True)

    evaluation_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    status: str
    score_confianca: int = Field(ge=0, le=100)
    metricas: Metricas
    triggers_ativados: tuple[str, ...]
    justificacoes_tecnicas: tuple[str, ...]
    is_fallback_weather: bool
    content_language: str


class Page(BaseModel):
    model_config = ConfigDict(frozen=True)

    items: list[dict]
    page: int
    page_size: int
    total: int
    total_pages: int


def paginate(items: list[dict], page: int, page_size: int) -> Page:
    total = len(items)
    total_pages = (total + page_size - 1) // page_size if page_size else 0
    start = (page - 1) * page_size
    return Page(
        items=items[start:start + page_size],
        page=page,
        page_size=page_size,
        total=total,
        total_pages=total_pages,
    )
