"""Tests for sliding-window API rate limiter and anti-DoS payload guard."""

import sys
from pathlib import Path

from fastapi.testclient import TestClient

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from main import app
from src.rate_limiter import (
    RULE_AI,
    RateLimitRule,
    SlidingWindowRateLimiter,
    get_rate_limiter,
    select_rule_for_path,
)


def test_rule_selection_tiers():
    assert select_rule_for_path("/api/v1/advisory").bucket == "ai"
    assert select_rule_for_path("/api/v1/audio-summary").bucket == "ai"
    assert select_rule_for_path("/api/v1/map-overview").bucket == "compute"
    assert select_rule_for_path("/api/v1/evaluate").bucket == "compute"
    assert select_rule_for_path("/api/v1/provinces").bucket == "general"
    assert select_rule_for_path("/health").bucket == "health"


def test_sliding_window_blocks_after_limit_and_recovers():
    limiter = SlidingWindowRateLimiter(max_keys=5)
    rule = RateLimitRule("test", max_requests=3, window_seconds=60)

    assert limiter.check_and_record("1.2.3.4", rule, now=10.0) == (True, 2, 0)
    assert limiter.check_and_record("1.2.3.4", rule, now=15.0) == (True, 1, 0)
    assert limiter.check_and_record("1.2.3.4", rule, now=20.0) == (True, 0, 0)

    allowed, remaining, retry_after = limiter.check_and_record("1.2.3.4", rule, now=25.0)
    assert allowed is False
    assert remaining == 0
    assert retry_after >= 1

    # Different IP remains isolated
    assert limiter.check_and_record("5.6.7.8", rule, now=25.0)[0] is True

    # At t=71, only t=10 expired so 15 and 20 remain -> 1 slot left
    assert limiter.check_and_record("1.2.3.4", rule, now=71.0) == (True, 0, 0)
    # At t=132 (> 71 + 60), entire sliding window cleared -> full quota restored
    assert limiter.check_and_record("1.2.3.4", rule, now=132.0) == (True, 2, 0)


def test_bounded_key_eviction_prevents_memory_dos():
    limiter = SlidingWindowRateLimiter(max_keys=100)
    rule = RateLimitRule("test", max_requests=2, window_seconds=60)
    for i in range(150):
        limiter.check_and_record(f"10.0.0.{i}", rule, now=1.0)
    assert len(limiter._buckets) == 100


def test_http_429_with_cors_and_headers_on_ai_flood():
    limiter = get_rate_limiter()
    limiter.reset()
    client = TestClient(app)

    headers = {
        "Origin": "http://localhost:5173",
        "X-Forwarded-For": "203.0.113.77",
    }

    # Burn the AI bucket safely on /api/v1/audio-summary validation or valid calls
    # Using an invalid province triggers 400 fast without touching Gemini while still exercising rate limiter
    for i in range(RULE_AI.max_requests):
        resp = client.post(
            "/api/v1/evaluate",
            json={"provincia": "Invalid"},
            headers={"Origin": "http://localhost:5173", "X-Forwarded-For": "203.0.113.88"},
        )
        if i == 0:
            assert "x-ratelimit-limit" in resp.headers

    # Now test strict AI route quota directly (Pydantic 422 exercises rate limiter without calling Gemini)
    for _ in range(RULE_AI.max_requests):
        resp = client.post(
            "/api/v1/advisory",
            json={"provincia": "Invalid"},
            headers=headers,
        )
        assert resp.status_code == 422

    blocked = client.post(
        "/api/v1/advisory",
        json={"provincia": "Invalid"},
        headers=headers,
    )
    assert blocked.status_code == 429
    body = blocked.json()
    assert body["limit"] == RULE_AI.max_requests
    assert "retry_after_seconds" in body
    assert blocked.headers.get("retry-after") is not None
    assert blocked.headers.get("x-ratelimit-remaining") == "0"
    assert blocked.headers.get("access-control-allow-origin") is not None
    limiter.reset()


def test_oversized_payload_rejected_with_413():
    client = TestClient(app)
    huge_payload = '{"provincia":"Huambo","padding":"' + ("a" * 80_000) + '"}'
    resp = client.post(
        "/api/v1/evaluate",
        content=huge_payload,
        headers={
            "Content-Type": "application/json",
            "X-Forwarded-For": "203.0.113.99",
        },
    )
    assert resp.status_code == 413
