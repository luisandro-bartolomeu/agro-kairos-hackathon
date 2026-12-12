import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .infrastructure.env_loader import load_env

load_env()

from .api.errors import register_error_handlers  # noqa: E402
from .api.middleware import CorrelationIdMiddleware, RateLimitMiddleware  # noqa: E402
from .api.routes import api_router, health_router  # noqa: E402
from .infrastructure.logging_utils import configure_logging, log_event  # noqa: E402
from .infrastructure.rate_limiter import SlidingWindowRateLimiter  # noqa: E402

EXPOSED_HEADERS = ["X-Correlation-ID", "X-RateLimit-Limit", "X-RateLimit-Remaining", "X-RateLimit-Reset", "Retry-After"]


def _cors_origins() -> list[str]:
    raw = os.getenv("CORS_ORIGINS") or os.getenv("ALLOWED_ORIGINS") or "*"
    return [origin.strip() for origin in raw.split(",") if origin.strip()] or ["*"]


def _synthesis_mode() -> str:
    if os.getenv("OFFLINE_MODE", "false").strip().lower() == "true":
        return "local"
    if os.getenv("GEMINI_API_KEY", "").strip():
        return "gemini"
    if os.getenv("OPENAI_API_KEY", "").strip():
        return "openai"
    return "local"


def create_app(limits: dict[str, int] | None = None, cors_origins: list[str] | None = None) -> FastAPI:
    load_env()
    configure_logging()
    app = FastAPI(title="AgroKairos", version="1.0.0")
    register_error_handlers(app)
    app.include_router(health_router)
    app.include_router(api_router)

    app.add_middleware(RateLimitMiddleware, limiter=SlidingWindowRateLimiter(), limits=limits)
    app.add_middleware(CorrelationIdMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cors_origins or _cors_origins(),
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["*"],
        expose_headers=EXPOSED_HEADERS,
    )
    mode = _synthesis_mode()
    log_event(
        "app_started",
        sintese=mode,
        modelo=os.getenv("GEMINI_MODEL", "gemini-2.0-flash") if mode == "gemini" else None,
    )
    return app


app = create_app()
