import ipaddress
import os
import re
import time
import uuid

from starlette.datastructures import Headers, MutableHeaders

from ..infrastructure.logging_utils import correlation_id_var, log_event, mask_ip
from ..infrastructure.rate_limiter import DEFAULT_LIMITS, RateDecision, SlidingWindowRateLimiter
from .errors import CORRELATION_HEADER, problem_response

MAX_BODY_BYTES = 64 * 1024

_CORRELATION_RE = re.compile(r"^[A-Za-z0-9._:\-]{1,128}$")
_AI_PATHS = frozenset({"/api/v1/advisory", "/api/v1/audio-summary"})
_COMPUTE_PATHS = frozenset({"/api/v1/evaluate", "/api/v1/map-overview", "/api/v1/optimal-planting"})
_BODY_METHODS = frozenset({"POST", "PUT", "PATCH"})


def client_ip(scope) -> str:
    if os.getenv("TRUST_FORWARDED_FOR", "true").lower() != "false":
        forwarded = Headers(scope=scope).get("x-forwarded-for")
        if forwarded:
            candidate = forwarded.split(",")[0].strip()
            try:
                return str(ipaddress.ip_address(candidate))
            except ValueError:
                pass
    client = scope.get("client")
    return client[0] if client else "unknown"


def classify(path: str) -> str:
    normalized = path.rstrip("/") or "/"
    if normalized == "/health":
        return "health"
    if normalized in _AI_PATHS:
        return "ai"
    if normalized in _COMPUTE_PATHS:
        return "compute"
    return "general"


def _rate_headers(decision: RateDecision) -> dict[str, str]:
    return {
        "X-RateLimit-Limit": str(decision.limit),
        "X-RateLimit-Remaining": str(decision.remaining),
        "X-RateLimit-Reset": str(decision.reset_seconds),
    }


def _scope_correlation_id(scope) -> str:
    return (scope.get("state") or {}).get("correlation_id") or correlation_id_var.get()


class CorrelationIdMiddleware:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        supplied = Headers(scope=scope).get(CORRELATION_HEADER.lower())
        correlation_id = supplied if supplied and _CORRELATION_RE.match(supplied) else str(uuid.uuid4())
        scope.setdefault("state", {})["correlation_id"] = correlation_id
        token = correlation_id_var.set(correlation_id)
        started = time.perf_counter()
        status = 500

        async def send_with_id(message):
            nonlocal status
            if message["type"] == "http.response.start":
                status = message["status"]
                MutableHeaders(scope=message)[CORRELATION_HEADER] = correlation_id
            await send(message)

        try:
            await self.app(scope, receive, send_with_id)
        finally:
            log_event(
                "http_request",
                level="info" if status < 500 else "error",
                correlation_id=correlation_id,
                method=scope.get("method"),
                path=scope.get("path"),
                status=status,
                duration_ms=round((time.perf_counter() - started) * 1000, 2),
                ip=mask_ip(client_ip(scope)),
            )
            correlation_id_var.reset(token)


class RateLimitMiddleware:
    def __init__(self, app, limiter: SlidingWindowRateLimiter | None = None, limits: dict[str, int] | None = None,
                 max_body: int = MAX_BODY_BYTES):
        self.app = app
        self.limiter = limiter or SlidingWindowRateLimiter()
        self.limits = {**DEFAULT_LIMITS, **(limits or {})}
        self.max_body = max_body

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope.get("method") == "OPTIONS":
            await self.app(scope, receive, send)
            return

        path = scope.get("path", "/")
        bucket = classify(path)
        decision = self.limiter.hit(f"{bucket}|{client_ip(scope)}", self.limits[bucket])
        rate_headers = _rate_headers(decision)
        correlation_id = _scope_correlation_id(scope)

        if not decision.allowed:
            response = problem_response(
                429,
                path,
                correlation_id,
                f"Excedeu o limite de pedidos. Aguarde {decision.retry_after} segundos e tente novamente.",
                {**rate_headers, "Retry-After": str(decision.retry_after)},
            )
            await response(scope, receive, send)
            return

        headers = Headers(scope=scope)
        declared = headers.get("content-length")
        if declared is not None and declared.isdigit() and int(declared) > self.max_body:
            await problem_response(413, path, correlation_id, None, rate_headers)(scope, receive, send)
            return

        if declared is None and scope.get("method") in _BODY_METHODS:
            buffered = []
            total = 0
            more = True
            while more:
                message = await receive()
                buffered.append(message)
                if message["type"] != "http.request":
                    break
                total += len(message.get("body", b""))
                if total > self.max_body:
                    await problem_response(413, path, correlation_id, None, rate_headers)(scope, receive, send)
                    return
                more = message.get("more_body", False)
            pending = iter(buffered)
            original_receive = receive

            async def receive(pending=pending, original_receive=original_receive):
                try:
                    return next(pending)
                except StopIteration:
                    return await original_receive()

        async def send_with_limits(message):
            if message["type"] == "http.response.start":
                response_headers = MutableHeaders(scope=message)
                for name, value in rate_headers.items():
                    response_headers[name] = value
            await send(message)

        await self.app(scope, receive, send_with_limits)
