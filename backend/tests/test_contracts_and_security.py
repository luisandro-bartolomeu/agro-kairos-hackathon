import re
from datetime import date

import pytest

from conftest import DEFAULT_IP, OTHER_IP, body

PROBLEM_TYPE = "application/problem+json"
ORIGIN = "http://localhost:5173"
PROBLEM_FIELDS = ("type", "title", "status", "detail", "instance", "correlation_id")


def assert_problem(response, status: int, instance: str | None = None):
    assert response.status_code == status, response.text
    assert response.headers["content-type"].startswith(PROBLEM_TYPE)
    payload = response.json()
    for field in PROBLEM_FIELDS:
        assert field in payload, f"ProblemDetails sem o campo {field}: {payload}"
    assert payload["status"] == status
    assert payload["type"].startswith("https://agrokairos.ao/errors/")
    assert payload["correlation_id"]
    assert payload["correlation_id"] == response.headers.get("x-correlation-id")
    if instance is not None:
        assert payload["instance"] == instance
    return payload


# AC-B01 — Health

def test_health_reports_ready_baseline(client):
    response = client.get("/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "healthy"
    assert payload["baseline_ready"] is True
    assert len(payload["provincias_ativas"]) == 3
    assert set(payload["provincias_ativas"]) == {"Huambo", "Bié", "Huíla"}
    assert len(payload["culturas_ativas"]) == 5
    assert set(payload["culturas_ativas"]) == {"Milho", "Feijão", "Soja", "Mandioca", "Arroz"}
    assert re.fullmatch(r"\d{4}-\d{2}-\d{2}", payload["data_servidor"])
    date.fromisoformat(payload["data_servidor"])


# AC-B03 — Validação & RFC 9457

INVALID_CASES = {
    "provincia_invalida": {"provincia": "Luanda"},
    "municipio_incompativel": {"municipio": "Lubango"},
    "municipio_desconhecido": {"municipio": "Cidade Inexistente"},
    "cultura_invalida": {"cultura": "Trigo"},
    "data_inexistente": {"data_consulta": "2026-02-30"},
    "data_malformada": {"data_consulta": "15/11/2026"},
    "lang_invalido": {"lang": "fr"},
}


@pytest.mark.parametrize("case", sorted(INVALID_CASES))
@pytest.mark.parametrize("path", ["/api/v1/evaluate", "/api/v1/advisory", "/api/v1/audio-summary"])
def test_invalid_input_returns_problem_details_422(client, case, path):
    response = client.post(path, json=body(**INVALID_CASES[case]), headers={"X-Correlation-ID": "req-invalid-1"})
    payload = assert_problem(response, 422, instance=path)
    assert payload["correlation_id"] == "req-invalid-1"
    assert payload["detail"].strip()


@pytest.mark.parametrize("missing", ["provincia", "municipio", "cultura", "data_consulta"])
def test_missing_required_field_returns_422(client, missing):
    payload = body()
    payload.pop(missing)
    assert_problem(client.post("/api/v1/evaluate", json=payload), 422, instance="/api/v1/evaluate")


@pytest.mark.parametrize("lang", ["pt-PT", "pt-AO", "en-US", "EN"])
def test_language_variants_are_accepted(client, lang):
    response = client.post("/api/v1/evaluate", json=body(lang=lang))
    assert response.status_code == 200, response.text
    assert response.json()["content_language"] == lang.lower()[:2]


def test_accent_and_case_tolerant_names_are_accepted(client):
    response = client.post(
        "/api/v1/evaluate",
        json=body(provincia="huambo", municipio=" CAALA ", cultura="milho"),
    )
    assert response.status_code == 200, response.text


def test_unknown_route_returns_problem_details_404(client):
    assert_problem(client.get("/api/v1/rota-inexistente"), 404, instance="/api/v1/rota-inexistente")


# AC-B04 — Paginação

def test_municipalities_pagination_contract(client):
    response = client.get("/api/v1/municipalities", params={"provincia": "Huambo", "page": 1, "page_size": 5})
    assert response.status_code == 200
    payload = response.json()
    assert len(payload["items"]) == 5
    assert payload["total"] == 11
    assert payload["total_pages"] == 3
    assert payload["page"] == 1
    assert payload["page_size"] == 5


def test_municipalities_last_page_has_remaining_items(client):
    payload = client.get("/api/v1/municipalities", params={"provincia": "Huambo", "page": 3, "page_size": 5}).json()
    assert len(payload["items"]) == 1
    assert payload["total"] == 11


@pytest.mark.parametrize("provincia,total", [("Huambo", 11), ("Bié", 9), ("Huíla", 13)])
def test_municipality_totals_per_province(client, provincia, total):
    payload = client.get("/api/v1/municipalities", params={"provincia": provincia, "page_size": 100}).json()
    assert payload["total"] == total
    assert len(payload["items"]) == total


@pytest.mark.parametrize("path", ["/api/v1/provinces", "/api/v1/crops", "/api/v1/municipalities"])
@pytest.mark.parametrize("params", [{"page_size": 101}, {"page": 0}, {"page": -1}])
def test_invalid_pagination_returns_422(client, path, params):
    assert_problem(client.get(path, params=params), 422, instance=path)


def test_provinces_and_crops_catalogs(client):
    provinces = client.get("/api/v1/provinces", params={"page": 1, "page_size": 20}).json()
    assert provinces["total"] == 3
    assert provinces["total_pages"] == 1
    crops = client.get("/api/v1/crops", params={"lang": "pt", "page": 1, "page_size": 20}).json()
    assert crops["total"] == 5
    assert len(crops["items"]) == 5


# AC-B08 — Anti-DoS (413) & Rate Limit (429)

def test_payload_over_64kb_returns_413_with_cors(client):
    oversized = body(municipio="x" * (70 * 1024))
    response = client.post("/api/v1/evaluate", json=oversized, headers={"Origin": ORIGIN})
    assert_problem(response, 413, instance="/api/v1/evaluate")
    assert response.headers.get("access-control-allow-origin") in ("*", ORIGIN)


def test_payload_just_under_limit_is_not_413(client):
    response = client.post("/api/v1/evaluate", json=body(municipio="x" * (60 * 1024)))
    assert response.status_code == 422


def test_advisory_rate_limit_per_ip(make_client):
    blocked_client = make_client(DEFAULT_IP)
    statuses = []
    last = None
    for _ in range(30):
        last = blocked_client.post("/api/v1/advisory", json=body(), headers={"Origin": ORIGIN})
        statuses.append(last.status_code)
        if last.status_code == 429:
            break

    assert 429 in statuses, f"Nenhum 429 após {len(statuses)} pedidos: {statuses}"
    assert statuses.index(429) == 20, f"Limite IA esperado = 20 pedidos/60s: {statuses}"
    assert all(code == 200 for code in statuses[:20]), statuses

    payload = assert_problem(last, 429, instance="/api/v1/advisory")
    assert payload["detail"].strip()
    assert int(last.headers["retry-after"]) >= 1
    assert last.headers["x-ratelimit-limit"] == "20"
    assert last.headers["x-ratelimit-remaining"] == "0"
    assert "x-ratelimit-reset" in last.headers
    assert last.headers.get("access-control-allow-origin") in ("*", ORIGIN)

    other_client = make_client(OTHER_IP)
    assert other_client.post("/api/v1/advisory", json=body()).status_code == 200


def test_rate_limit_buckets_are_independent(make_client):
    limited = make_client(DEFAULT_IP)
    for _ in range(21):
        limited.post("/api/v1/advisory", json=body())
    assert limited.post("/api/v1/advisory", json=body()).status_code == 429
    assert limited.get("/health").status_code == 200
    assert limited.post("/api/v1/evaluate", json=body()).status_code == 200


# AC-B09 — X-Correlation-ID & mascaramento

def test_correlation_id_is_propagated_to_response_and_logs(client, captured_logs):
    response = client.get("/health", headers={"X-Correlation-ID": "req-abc-123"})
    assert response.status_code == 200
    assert response.headers["x-correlation-id"] == "req-abc-123"
    assert "req-abc-123" in captured_logs()


def test_correlation_id_is_generated_when_absent(client):
    first = client.get("/health").headers.get("x-correlation-id")
    second = client.get("/health").headers.get("x-correlation-id")
    assert first and second
    assert first != second


def test_correlation_id_is_present_on_error_responses(client):
    response = client.post("/api/v1/evaluate", json=body(provincia="Luanda"), headers={"X-Correlation-ID": "req-err-9"})
    assert response.headers["x-correlation-id"] == "req-err-9"
    assert response.json()["correlation_id"] == "req-err-9"


def test_logs_mask_client_ip(client, captured_logs):
    client.get("/health", headers={"X-Correlation-ID": "req-mask-ip"})
    client.post("/api/v1/evaluate", json=body(provincia="Luanda"))
    logs = captured_logs()
    assert "req-mask-ip" in logs
    assert DEFAULT_IP not in logs
    assert "203.0.113.***" in logs


def test_logs_never_print_secrets(make_client, captured_logs, monkeypatch):
    fake_gemini = "AIzaSyFAKE_TEST_KEY_1234567890abcdef"
    fake_openai = "sk-test-FAKE-0123456789abcdefghij"
    monkeypatch.setenv("GEMINI_API_KEY", fake_gemini)
    monkeypatch.setenv("OPENAI_API_KEY", fake_openai)
    client = make_client(DEFAULT_IP)

    responses = [
        client.post(
            "/api/v1/advisory",
            json=body(),
            headers={"Authorization": f"Bearer {fake_openai}", "X-Correlation-ID": "req-secret-1"},
        ),
        client.post("/api/v1/evaluate", json=body(cultura=fake_gemini)),
        client.get(f"/api/v1/crops?lang=pt&api_key={fake_gemini}"),
    ]
    logs = captured_logs()
    assert "req-secret-1" in logs
    for secret in (fake_gemini, fake_openai):
        assert secret not in logs
        assert secret not in responses[0].text
