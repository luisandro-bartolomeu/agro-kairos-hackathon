"""Sliding-window in-memory rate limiter and body-size guard for AgroKairos API.

Protects public HTTP endpoints—especially Gemini-backed synthesis (/advisory, /audio-summary)
and multi-municipality aggregation (/map-overview)—against bots, scraping floods, and DoS.
"""

from __future__ import annotations

import os
import threading
import time
from collections import OrderedDict, deque
from dataclasses import dataclass
from typing import Deque, Optional, Tuple

from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

MAX_BODY_BYTES = int(os.getenv("RATE_LIMIT_MAX_BODY_BYTES", str(64 * 1024)))


@dataclass(frozen=True)
class RateLimitRule:
    """Requests allowed per sliding window for a route bucket."""

    bucket: str
    max_requests: int
    window_seconds: int = 60


def _env_int(name: str, default: int) -> int:
    raw = os.getenv(name)
    if raw is None:
        return default
    try:
        parsed = int(raw)
        return parsed if parsed > 0 else default
    except ValueError:
        return default


DEFAULT_WINDOW_SECONDS = _env_int("RATE_LIMIT_WINDOW_SECONDS", 60)

RULE_HEALTH = RateLimitRule("health", _env_int("RATE_LIMIT_HEALTH_MAX", 300), DEFAULT_WINDOW_SECONDS)
RULE_AI = RateLimitRule("ai", _env_int("RATE_LIMIT_AI_MAX", 20), DEFAULT_WINDOW_SECONDS)
RULE_COMPUTE = RateLimitRule("compute", _env_int("RATE_LIMIT_COMPUTE_MAX", 45), DEFAULT_WINDOW_SECONDS)
RULE_GENERAL = RateLimitRule("general", _env_int("RATE_LIMIT_GENERAL_MAX", 120), DEFAULT_WINDOW_SECONDS)

AI_PATHS = frozenset({"/api/v1/advisory", "/api/v1/audio-summary"})
COMPUTE_PATHS = frozenset({"/api/v1/map-overview", "/api/v1/evaluate", "/api/v1/optimal-planting"})
HEALTH_PATHS = frozenset({"/", "/health"})


def select_rule_for_path(path: str) -> RateLimitRule:
    """Maps a request path to its protection tier."""
    if path in HEALTH_PATHS:
        return RULE_HEALTH
    if path in AI_PATHS:
        return RULE_AI
    if path in COMPUTE_PATHS or path.endswith("/epoca-plantio"):
        return RULE_COMPUTE
    return RULE_GENERAL


def extract_client_ip(request: Request) -> str:
    """Extracts client IP cleanly across reverse proxies (Render, Cloudflare, Nginx)."""
    forwarded_for = request.headers.get("x-forwarded-for", "").strip()
    if forwarded_for:
        first_hop = forwarded_for.split(",")[0].strip()
        if first_hop:
            return first_hop[:64]

    real_ip = request.headers.get("x-real-ip", "").strip()
    if real_ip:
        return real_ip[:64]

    if request.client and request.client.host:
        return str(request.client.host)[:64]
    return "unknown"


class SlidingWindowRateLimiter:
    """Thread-safe bounded sliding-window rate limiter to prevent DoS & memory exhaustion."""

    def __init__(self, max_keys: int = 10_000) -> None:
        self._lock = threading.Lock()
        self._max_keys = max(100, max_keys)
        self._buckets: OrderedDict[Tuple[str, str], Deque[float]] = OrderedDict()

    def check_and_record(self, client_ip: str, rule: RateLimitRule, now: Optional[float] = None) -> Tuple[bool, int, int]:
        """Records attempt and returns (allowed, remaining, retry_after_seconds)."""
        ts = time.monotonic() if now is None else now
        cutoff = ts - rule.window_seconds
        key = (client_ip, rule.bucket)

        with self._lock:
            history = self._buckets.get(key)
            if history is None:
                if len(self._buckets) >= self._max_keys:
                    self._buckets.popitem(last=False)
                history = deque()
                self._buckets[key] = history
            else:
                self._buckets.move_to_end(key)

            while history and history[0] <= cutoff:
                history.popleft()

            if len(history) >= rule.max_requests:
                retry_after = max(1, int(history[0] + rule.window_seconds - ts) + 1)
                return False, 0, retry_after

            history.append(ts)
            remaining = max(0, rule.max_requests - len(history))
            return True, remaining, 0

    def reset(self) -> None:
        """Clears all recorded client counters (useful in tests)."""
        with self._lock:
            self._buckets.clear()


_default_limiter = SlidingWindowRateLimiter()


def get_rate_limiter() -> SlidingWindowRateLimiter:
    """Returns the shared application rate limiter instance."""
    return _default_limiter


class RateLimitMiddleware(BaseHTTPMiddleware):
    """FastAPI middleware enforcing per-IP sliding-window limits and request size caps."""

    def __init__(self, app, limiter: Optional[SlidingWindowRateLimiter] = None, enabled: Optional[bool] = None) -> None:
        super().__init__(app)
        self._limiter = limiter or get_rate_limiter()
        if enabled is None:
            env_flag = os.getenv("RATE_LIMIT_ENABLED", "true").strip().lower()
            self._enabled = env_flag not in {"0", "false", "no", "off"}
        else:
            self._enabled = enabled

    async def dispatch(self, request: Request, call_next):
        if not self._enabled or request.method == "OPTIONS":
            return await call_next(request)

        # Reject oversized payloads early before body parsing
        content_length = request.headers.get("content-length")
        if content_length:
            try:
                if int(content_length) > MAX_BODY_BYTES:
                    return JSONResponse(
                        status_code=413,
                        content={"detail": "Pedido demasiado grande."},
                    )
            except ValueError:
                pass

        rule = select_rule_for_path(request.url.path)
        client_ip = extract_client_ip(request)
        allowed, remaining, retry_after = self._limiter.check_and_record(client_ip, rule)

        if not allowed:
            return JSONResponse(
                status_code=429,
                headers={
                    "Retry-After": str(retry_after),
                    "X-RateLimit-Limit": str(rule.max_requests),
                    "X-RateLimit-Remaining": "0",
                    "X-RateLimit-Reset": str(retry_after),
                },
                content={
                    "detail": "Demasiados pedidos enviados. Aguarde alguns segundos antes de tentar novamente.",
                    "retry_after_seconds": retry_after,
                    "limit": rule.max_requests,
                    "window_seconds": rule.window_seconds,
                },
            )

        response = await call_next(request)
        response.headers.setdefault("X-RateLimit-Limit", str(rule.max_requests))
        response.headers.setdefault("X-RateLimit-Remaining", str(remaining))
        return response
