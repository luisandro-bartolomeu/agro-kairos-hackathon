import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api.errors import register_error_handlers
from .api.middleware import CorrelationIdMiddleware, RateLimitMiddleware
from .api.routes import api_router, health_router
from .infrastructure.logging_utils import configure_logging
from .infrastructure.rate_limiter import SlidingWindowRateLimiter

EXPOSED_HEADERS = ["X-Correlation-ID", "X-RateLimit-Limit", "X-RateLimit-Remaining", "X-RateLimit-Reset", "Retry-After"]


def _cors_origins() -> list[str]:
    raw = os.getenv("CORS_ORIGINS", "*")
    return [origin.strip() for origin in raw.split(",") if origin.strip()] or ["*"]


def create_app(limits: dict[str, int] | None = None, cors_origins: list[str] | None = None) -> FastAPI:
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
    return app


app = create_app()
