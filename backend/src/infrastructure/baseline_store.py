import json
import os
import threading
from dataclasses import dataclass
from pathlib import Path
from types import MappingProxyType

from ..domain import catalog

DATA_DIR = Path(__file__).resolve().parents[2] / "data"
BASELINE_FILE = "processed_baseline.json"
IMERG_FILE = "imerg_manifest.json"

_RAIN_PROFILE_MM = {1: 200, 2: 190, 3: 210, 4: 130, 5: 20, 6: 2, 7: 1, 8: 5, 9: 40, 10: 110, 11: 190, 12: 210}


@dataclass(frozen=True)
class MonthClimate:
    month: int
    chuva_mm: float
    prob_dia_chuvoso_pct: float
    humidade_raiz_p25: float
    humidade_raiz_p50: float
    humidade_raiz_p75: float
    humidade_topo: float
    temperatura_media_c: float


@dataclass(frozen=True)
class WeekCurve:
    week: int
    probabilidade_sementeira_pct: float
    humidade_raiz_mediana: float
    humidade_topo_media: float


def _clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def _num(record: dict, key: str, default: float | None = None) -> float:
    if key in record and record[key] is not None:
        return float(record[key])
    if default is None:
        raise KeyError(key)
    return default


def _parse_month(record: dict, month: int) -> MonthClimate:
    p50 = _num(record, "gwetroot_p50")
    return MonthClimate(
        month=month,
        chuva_mm=_num(record, "chuva_media_mensal_mm"),
        prob_dia_chuvoso_pct=_num(record, "probabilidade_dia_chuvoso_pct", 0.0),
        humidade_raiz_p25=_num(record, "gwetroot_p25", p50),
        humidade_raiz_p50=p50,
        humidade_raiz_p75=_num(record, "gwetroot_p75", p50),
        humidade_topo=_num(record, "gwettop_media", p50),
        temperatura_media_c=_num(record, "temperatura_media_c", 0.0),
    )


def _parse_week(record: dict, week: int) -> WeekCurve:
    return WeekCurve(
        week=week,
        probabilidade_sementeira_pct=_num(record, "probabilidade_sementeira_pct"),
        humidade_raiz_mediana=_num(record, "gwetroot_mediana", 0.0),
        humidade_topo_media=_num(record, "gwettop_media", 0.0),
    )


def _parse_province(entry: dict, provincia: str) -> tuple[dict, dict]:
    months = {}
    for m in range(1, 13):
        months[m] = _parse_month(entry["linha_base_mensal"][str(m)], m)
    try:
        weeks = {w: _parse_week(entry["curva_sementeira_semanal"][str(w)], w) for w in range(1, 53)}
    except (KeyError, TypeError, ValueError):
        weeks = _fallback_weeks(provincia, months)
    return months, weeks


def _month_of_week(week: int) -> int:
    return min(12, int((week - 1) / 4.345) + 1)


def _fallback_weeks(provincia: str, months: dict) -> dict:
    ref = catalog.REFERENCIA_NOVEMBRO[provincia]
    weeks = {}
    for w in range(1, 53):
        clim = months[_month_of_week(w)]
        pct = round(_clamp((clim.chuva_mm - 60) / 160, 0, 1) * 80)
        if w == 47:
            pct = ref["semana47_pct"]
        weeks[w] = WeekCurve(w, float(pct), clim.humidade_raiz_p50, clim.humidade_topo)
    return weeks


def _fallback_province(provincia: str) -> tuple[dict, dict]:
    ref = catalog.REFERENCIA_NOVEMBRO[provincia]
    scale = ref["chuva_mm"] / _RAIN_PROFILE_MM[11]
    months = {}
    for m in range(1, 13):
        chuva = round(_RAIN_PROFILE_MM[m] * scale, 1)
        humidade = round(ref["humidade_raiz"] * (0.35 + 0.65 * min(1.0, chuva / ref["chuva_mm"])), 2)
        months[m] = MonthClimate(
            month=m,
            chuva_mm=chuva,
            prob_dia_chuvoso_pct=round(_clamp(chuva / 600, 0, 0.6) * 100, 1),
            humidade_raiz_p25=round(humidade * 0.85, 2),
            humidade_raiz_p50=humidade,
            humidade_raiz_p75=round(humidade * 1.15, 2),
            humidade_topo=round(humidade * 0.9, 2),
            temperatura_media_c=20.0,
        )
    return months, _fallback_weeks(provincia, months)


def _read_json(path: Path):
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


class BaselineStore:
    def __init__(self, months: dict, weeks: dict, source: str, imerg_ready: bool):
        self._months = {p: MappingProxyType(m) for p, m in months.items()}
        self._weeks = {p: MappingProxyType(w) for p, w in weeks.items()}
        self.source = source
        self.imerg_ready = imerg_ready

    @classmethod
    def load(cls, data_dir: Path | None = None) -> "BaselineStore":
        base = Path(data_dir) if data_dir else Path(os.getenv("BASELINE_DIR", str(DATA_DIR)))
        raw = {}
        source = "arquivo"
        try:
            raw = _read_json(base / BASELINE_FILE).get("provincias", {})
        except (OSError, ValueError, AttributeError):
            source = "memoria"
        by_key = {catalog.normalize(k): v for k, v in raw.items()} if isinstance(raw, dict) else {}
        months, weeks = {}, {}
        for provincia in catalog.PROVINCIAS:
            try:
                months[provincia], weeks[provincia] = _parse_province(by_key[catalog.normalize(provincia)], provincia)
            except (KeyError, TypeError, ValueError):
                months[provincia], weeks[provincia] = _fallback_province(provincia)
                source = "memoria" if source == "memoria" else "misto"
        try:
            imerg_ready = bool(_read_json(base / IMERG_FILE).get("provinces"))
        except (OSError, ValueError, AttributeError):
            imerg_ready = False
        return cls(months, weeks, source, imerg_ready)

    @property
    def baseline_ready(self) -> bool:
        return all(p in self._months for p in catalog.PROVINCIAS)

    @property
    def provincias_ativas(self) -> tuple[str, ...]:
        return tuple(p for p in catalog.PROVINCIAS if p in self._months)

    def month(self, provincia: str, month: int) -> MonthClimate:
        return self._months[provincia][month]

    def week(self, provincia: str, week: int) -> WeekCurve:
        return self._weeks[provincia][week]

    def month_curve(self, provincia: str) -> tuple[MonthClimate, ...]:
        return tuple(self._months[provincia][m] for m in range(1, 13))

    def week_curve(self, provincia: str) -> tuple[WeekCurve, ...]:
        return tuple(self._weeks[provincia][w] for w in range(1, 53))


_store: BaselineStore | None = None
_lock = threading.Lock()


def get_store() -> BaselineStore:
    global _store
    if _store is None:
        with _lock:
            if _store is None:
                _store = BaselineStore.load()
    return _store
