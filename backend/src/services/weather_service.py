import os
import threading
import time
from collections import OrderedDict
from dataclasses import dataclass
from datetime import date
from typing import Callable

import requests

from ..domain import catalog
from ..domain.models import ConsultaRequest
from ..infrastructure.logging_utils import log_event

FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
WEATHER_TIMEOUT_SECONDS = 8
CACHE_TTL_SECONDS = 600.0
FAILURE_TTL_SECONDS = 60.0
CACHE_MAX_ITEMS = 256
PAST_DAYS = 7
FORECAST_DAYS = 7

_MISSING = object()


class TtlLruCache:
    def __init__(self, max_items: int = CACHE_MAX_ITEMS, ttl: float = CACHE_TTL_SECONDS,
                 clock: Callable[[], float] = time.monotonic):
        self._max_items = max_items
        self._ttl = ttl
        self._clock = clock
        self._items: "OrderedDict[object, tuple[float, object]]" = OrderedDict()
        self._lock = threading.Lock()

    def get(self, key, default=None):
        with self._lock:
            entry = self._items.get(key, _MISSING)
            if entry is _MISSING:
                return default
            expires_at, value = entry
            if expires_at <= self._clock():
                del self._items[key]
                return default
            self._items.move_to_end(key)
            return value

    def set(self, key, value, ttl: float | None = None) -> None:
        with self._lock:
            self._items[key] = (self._clock() + (self._ttl if ttl is None else ttl), value)
            self._items.move_to_end(key)
            while len(self._items) > self._max_items:
                self._items.popitem(last=False)

    def clear(self) -> None:
        with self._lock:
            self._items.clear()

    def __len__(self) -> int:
        with self._lock:
            return len(self._items)


@dataclass(frozen=True)
class WeatherSnapshot:
    chuva_recente_mm: float
    previsao_7dias_mm: float


_COORDS = {(prov, nome): (lat, lon) for nome, prov, lat, lon in catalog.MUNICIPIOS}
_cache = TtlLruCache()
_UNAVAILABLE = "indisponivel"


def offline_mode() -> bool:
    return os.getenv("OFFLINE_MODE", "false").strip().lower() == "true"


def _sum(values) -> float:
    return round(sum(float(v) for v in values if v is not None), 1)


def _fetch(lat: float, lon: float) -> WeatherSnapshot:
    response = requests.get(
        FORECAST_URL,
        params={
            "latitude": lat,
            "longitude": lon,
            "daily": "precipitation_sum",
            "past_days": PAST_DAYS,
            "forecast_days": FORECAST_DAYS,
            "timezone": "Africa/Luanda",
        },
        timeout=WEATHER_TIMEOUT_SECONDS,
    )
    response.raise_for_status()
    daily = response.json()["daily"]["precipitation_sum"]
    if len(daily) < PAST_DAYS + 1:
        raise ValueError("série diária incompleta")
    return WeatherSnapshot(_sum(daily[:PAST_DAYS]), _sum(daily[PAST_DAYS:PAST_DAYS + FORECAST_DAYS]))


def get_recent_weather(request: ConsultaRequest, today: date | None = None) -> WeatherSnapshot | None:
    if offline_mode() or request.data_consulta != (today or date.today()):
        return None
    coords = _COORDS.get((request.provincia, request.municipio))
    if coords is None:
        return None
    key = (round(coords[0], 3), round(coords[1], 3), request.data_consulta.isoformat())
    cached = _cache.get(key)
    if cached is not None:
        return None if cached == _UNAVAILABLE else cached
    try:
        snapshot = _fetch(*coords)
    except (requests.RequestException, KeyError, TypeError, ValueError) as exc:
        log_event("weather_fallback", level="warning", error_type=type(exc).__name__, municipio=request.municipio)
        _cache.set(key, _UNAVAILABLE, FAILURE_TTL_SECONDS)
        return None
    _cache.set(key, snapshot)
    return snapshot
