import re
from concurrent.futures import ThreadPoolExecutor

import pytest

from conftest import OTHER_IP, body, iter_strings

FORBIDDEN_PATTERNS = [
    re.compile(r"mann[\s-]*kendall", re.IGNORECASE),
    re.compile(r"\bsarima\b", re.IGNORECASE),
    re.compile(r"\bp[\s-]*valor\b", re.IGNORECASE),
    re.compile(r"\bp[\s-]*value\b", re.IGNORECASE),
    re.compile(r"\bP25\b", re.IGNORECASE),
    re.compile(r"\bP50\b", re.IGNORECASE),
    re.compile(r"gwetroot", re.IGNORECASE),
    re.compile(r"gwettop", re.IGNORECASE),
    re.compile(r"nasa\s*power", re.IGNORECASE),
    re.compile(r"open[\s-]*meteo", re.IGNORECASE),
    re.compile(r"\bAPI\b"),
    re.compile(r"\birm[aã]os?\b", re.IGNORECASE),
    re.compile(r"\bamig[oa]s?\b", re.IGNORECASE),
    re.compile(r"100\s*%"),
]

FARMER_FIELDS_SKIP = {"cache_key", "evaluation_id", "advisory_id", "status", "fonte_sintese", "content_language"}

MARKDOWN = re.compile(r"(\*\*|###|\*|`)")
DECIMAL_MOISTURE = re.compile(r"\b0[.,]\d+\b")

SCENARIOS = [
    {},
    {"data_consulta": "2026-07-15"},
    {"data_consulta": "2026-09-20"},
    {"provincia": "Huíla", "municipio": "Lubango", "cultura": "Soja"},
    {"provincia": "Bié", "municipio": "Kuito", "cultura": "Mandioca"},
]


def farmer_texts(payload: dict) -> list[str]:
    texts = []
    for key, value in payload.items():
        if key in FARMER_FIELDS_SKIP:
            continue
        texts.extend(iter_strings(value))
    return texts


def assert_clean_language(payload: dict):
    for text in farmer_texts(payload):
        for pattern in FORBIDDEN_PATTERNS:
            assert not pattern.search(text), f"Termo proibido {pattern.pattern!r} em: {text!r}"


# AC-B06 — Offline & Zero Jargão

@pytest.mark.parametrize("lang", ["pt", "en"])
@pytest.mark.parametrize("scenario", range(len(SCENARIOS)))
def test_advisory_offline_fallback_and_clean_language(client, scenario, lang):
    response = client.post("/api/v1/advisory", json=body(lang=lang, **SCENARIOS[scenario]))
    assert response.status_code == 200, response.text
    payload = response.json()
    assert payload["is_fallback_weather"] is True
    assert payload["fonte_sintese"] == "local"
    assert payload["content_language"] == lang
    assert payload["recomendacao_extensao"].strip()
    assert_clean_language(payload)


@pytest.mark.parametrize("lang", ["pt", "en"])
@pytest.mark.parametrize("scenario", range(len(SCENARIOS)))
def test_audio_summary_offline_fallback_and_clean_language(client, scenario, lang):
    response = client.post("/api/v1/audio-summary", json=body(lang=lang, **SCENARIOS[scenario]))
    assert response.status_code == 200, response.text
    payload = response.json()
    assert payload["fonte_sintese"] == "local"
    assert payload["content_language"] == lang
    assert payload["resumo_audio"].strip()
    assert_clean_language(payload)


@pytest.mark.parametrize("scenario", range(len(SCENARIOS)))
def test_evaluate_justifications_use_clean_language(client, scenario):
    response = client.post("/api/v1/evaluate", json=body(**SCENARIOS[scenario]))
    assert response.status_code == 200, response.text
    assert_clean_language(response.json())


def test_offline_mode_ignores_configured_llm_key(make_client, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "AIzaSyFAKE_OFFLINE_KEY_000000000000")
    monkeypatch.setenv("OFFLINE_MODE", "true")
    response = make_client(OTHER_IP).post("/api/v1/advisory", json=body())
    assert response.status_code == 200, response.text
    assert response.json()["fonte_sintese"] == "local"


# AC-B07 — Áudio limpo, cache e concorrência

@pytest.mark.parametrize("lang", ["pt", "en"])
@pytest.mark.parametrize("scenario", range(len(SCENARIOS)))
def test_audio_summary_has_no_markdown_or_decimal_moisture(client, scenario, lang):
    payload = client.post("/api/v1/audio-summary", json=body(lang=lang, **SCENARIOS[scenario])).json()
    resumo = payload["resumo_audio"]
    assert not MARKDOWN.search(resumo), f"Markdown no resumo: {resumo!r}"
    assert not DECIMAL_MOISTURE.search(resumo), f"Humidade decimal no resumo: {resumo!r}"


def test_audio_summary_contract_matches_evaluate(client):
    evaluation = client.post("/api/v1/evaluate", json=body()).json()
    payload = client.post("/api/v1/audio-summary", json=body()).json()
    assert payload["status"] == evaluation["status"]
    assert payload["score_confianca"] == evaluation["score_confianca"]
    assert payload["provincia"] == "Huambo"
    assert payload["municipio"] == "Caála"
    assert payload["cultura"] == "Milho"
    assert payload["data_consulta"] == "2026-11-15"


def test_audio_cache_key_is_normalized(client):
    accented = client.post("/api/v1/audio-summary", json=body()).json()
    loose = client.post(
        "/api/v1/audio-summary",
        json=body(provincia=" huambo ", municipio=" caala ", cultura="MILHO"),
    ).json()
    assert accented["cache_key"] == "huambo|caala|milho|2026-11-15|pt"
    assert loose["cache_key"] == accented["cache_key"]
    assert loose["resumo_audio"] == accented["resumo_audio"]


def test_audio_cache_key_changes_with_language(client):
    pt = client.post("/api/v1/audio-summary", json=body(lang="pt")).json()
    en = client.post("/api/v1/audio-summary", json=body(lang="en")).json()
    assert en["cache_key"] == "huambo|caala|milho|2026-11-15|en"
    assert pt["cache_key"] != en["cache_key"]
    assert pt["resumo_audio"] != en["resumo_audio"]


def test_parallel_audio_summary_is_consistent(client):
    variants = [
        body(),
        body(municipio=" caala "),
        body(provincia="HUAMBO", cultura="milho"),
        body(municipio="Caala"),
    ]
    requests = [variants[index % len(variants)] for index in range(16)]

    def call(payload):
        response = client.post("/api/v1/audio-summary", json=payload)
        return response.status_code, response.json()

    with ThreadPoolExecutor(max_workers=8) as pool:
        results = list(pool.map(call, requests))

    assert all(status == 200 for status, _ in results), [status for status, _ in results]
    signatures = {(p["cache_key"], p["status"], p["score_confianca"], p["resumo_audio"]) for _, p in results}
    assert len(signatures) == 1, signatures


def test_parallel_evaluate_is_deterministic(client):
    scenarios = [body(**SCENARIOS[index % len(SCENARIOS)]) for index in range(20)]

    def call(payload):
        response = client.post("/api/v1/evaluate", json=payload)
        assert response.status_code == 200, response.text
        data = response.json()
        return payload["data_consulta"], payload["provincia"], data["status"], data["score_confianca"], data["evaluation_id"]

    with ThreadPoolExecutor(max_workers=8) as pool:
        results = list(pool.map(call, scenarios))

    by_scenario = {}
    for data_consulta, provincia, status, score, _ in results:
        by_scenario.setdefault((data_consulta, provincia), set()).add((status, score))
    assert all(len(values) == 1 for values in by_scenario.values()), by_scenario
    assert len({result[4] for result in results}) == len(results)
