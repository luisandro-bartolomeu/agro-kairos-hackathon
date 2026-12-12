import uuid

import pytest

from conftest import as_text, body, find_dicts

STATES = {"FAVORAVEL", "AGUARDAR", "DESFAVORAVEL"}
METRIC_KEYS = {"chuva_acumulada_recente_mm", "humidade_solo_raiz", "previsao_7dias_mm"}


def is_uuid4(value) -> bool:
    try:
        return uuid.UUID(str(value)).version == 4
    except ValueError:
        return False


def evaluate(client, **overrides) -> dict:
    response = client.post("/api/v1/evaluate", json=body(**overrides))
    assert response.status_code == 200, response.text
    return response.json()


# AC-B02 — Determinismo & Paridade

def test_evaluate_response_contract(client):
    payload = evaluate(client)
    assert is_uuid4(payload["evaluation_id"])
    assert payload["status"] in STATES
    assert isinstance(payload["score_confianca"], int)
    assert 0 <= payload["score_confianca"] <= 100
    assert METRIC_KEYS <= set(payload["metricas"])
    assert isinstance(payload["triggers_ativados"], list)
    assert isinstance(payload["justificacoes_tecnicas"], list)
    assert isinstance(payload["is_fallback_weather"], bool)
    assert payload["content_language"] == "pt"


def test_evaluate_is_deterministic_with_unique_ids(client):
    runs = [evaluate(client) for _ in range(3)]
    assert len({(r["status"], r["score_confianca"], as_text(r["metricas"])) for r in runs}) == 1
    ids = [r["evaluation_id"] for r in runs]
    assert len(set(ids)) == 3
    assert all(is_uuid4(value) for value in ids)


@pytest.mark.parametrize(
    "overrides",
    [
        {},
        {"data_consulta": "2026-07-15"},
        {"data_consulta": "2026-09-20"},
        {"provincia": "Huíla", "municipio": "Lubango", "cultura": "Soja"},
        {"provincia": "Bié", "municipio": "Kuito", "cultura": "Feijão", "lang": "en"},
    ],
)
def test_evaluate_and_advisory_parity(client, overrides):
    evaluation = evaluate(client, **overrides)
    response = client.post("/api/v1/advisory", json=body(**overrides))
    assert response.status_code == 200, response.text
    advisory = response.json()
    assert advisory["status"] == evaluation["status"]
    assert advisory["score_confianca"] == evaluation["score_confianca"]
    assert advisory["metricas"] == evaluation["metricas"]
    assert is_uuid4(advisory["advisory_id"])
    assert advisory["advisory_id"] != evaluation["evaluation_id"]
    assert advisory["recomendacao_extensao"].strip()
    assert advisory["fonte_sintese"] in {"gemini", "openai", "local"}
    assert isinstance(advisory["is_fallback_weather"], bool)
    assert advisory["content_language"] == body(**overrides)["lang"]


# AC-B05 — Sazonalidade

def test_cacimbo_july_is_unfavorable_for_maize_in_huambo(client):
    assert evaluate(client, data_consulta="2026-07-15")["status"] == "DESFAVORAVEL"


def test_november_is_favorable_for_maize_in_huambo(client):
    assert evaluate(client, data_consulta="2026-11-15")["status"] == "FAVORAVEL"


@pytest.mark.parametrize("data_consulta", ["2026-06-10", "2026-07-15", "2026-08-20"])
def test_cacimbo_months_are_never_favorable(client, data_consulta):
    assert evaluate(client, data_consulta=data_consulta)["status"] == "DESFAVORAVEL"


@pytest.mark.parametrize("data_consulta", ["2026-09-15", "2026-10-15"])
def test_transition_months_are_never_favorable(client, data_consulta):
    assert evaluate(client, data_consulta=data_consulta)["status"] != "FAVORAVEL"


def test_non_today_query_uses_historical_climatology(client):
    payload = evaluate(client, data_consulta="2026-11-15")
    assert payload["is_fallback_weather"] is True


# AC-B10 — Mapa & Ciclo

def _status_entries(payload, name: str):
    keys = ("municipio", "nome", "name", "provincia")

    def matches(item):
        return "status" in item and any(item.get(key) == name for key in keys)

    return list(find_dicts(payload, matches))


def test_map_overview_matches_evaluate(client):
    params = {"cultura": "Milho", "data_consulta": "2026-11-15", "provincia": "Huambo", "lang": "pt"}
    response = client.get("/api/v1/map-overview", params=params)
    assert response.status_code == 200, response.text
    payload = response.json()

    for provincia in ("Huambo", "Bié", "Huíla"):
        assert _status_entries(payload, provincia), f"map-overview sem estado para {provincia}"

    expected = evaluate(client, municipio="Caála")
    entries = _status_entries(payload, "Caála")
    assert entries, "map-overview sem o município Caála"
    assert all(entry["status"] == expected["status"] for entry in entries)
    with_score = [entry for entry in entries if "score_confianca" in entry]
    assert all(entry["score_confianca"] == expected["score_confianca"] for entry in with_score)

    huambo_municipios = {"Huambo", "Bailundo", "Caála", "Catchiungo", "Chicala-Choloanga", "Chinjenje",
                         "Ecunha", "Londuimbali", "Longonjo", "Mungo", "Ucuma"}
    for municipio in huambo_municipios:
        assert _status_entries(payload, municipio), f"map-overview sem o município {municipio}"


def test_map_overview_rejects_invalid_province(client):
    response = client.get(
        "/api/v1/map-overview",
        params={"cultura": "Milho", "data_consulta": "2026-11-15", "provincia": "Luanda", "lang": "pt"},
    )
    assert response.status_code == 422
    assert response.headers["content-type"].startswith("application/problem+json")


def test_optimal_planting_huila_false_start_risk(client):
    params = {"provincia": "Huíla", "cultura": "Milho", "municipio": "Lubango", "data_consulta": "2026-11-15", "lang": "pt"}
    response = client.get("/api/v1/optimal-planting", params=params)
    assert response.status_code == 200, response.text
    payload = response.json()

    risco = payload["risco_falsa_partida"]
    assert risco["probabilidade_pct"] == 38
    frequencia = str(risco["frequencia_historica"])
    assert "9" in frequencia and "24" in frequencia
    ic90 = as_text(risco["ic90_pct"])
    assert "21" in ic90 and "57" in ic90

    assert payload["janela_recomendada"]
    assert len(payload["ciclo_anual_52s"]) == 52
    assert len(payload["ciclo_mensal_12m"]) == 12

    expected = evaluate(client, provincia="Huíla", municipio="Lubango")
    assert payload["avaliacao_atual"]["status"] == expected["status"]
    assert payload["avaliacao_atual"]["score_confianca"] == expected["score_confianca"]


@pytest.mark.parametrize("provincia,municipio,pct", [("Huambo", "Caála", 0), ("Bié", "Kuito", 8)])
def test_optimal_planting_false_start_reference(client, provincia, municipio, pct):
    params = {"provincia": provincia, "cultura": "Milho", "municipio": municipio, "data_consulta": "2026-11-15", "lang": "pt"}
    response = client.get("/api/v1/optimal-planting", params=params)
    assert response.status_code == 200, response.text
    assert response.json()["risco_falsa_partida"]["probabilidade_pct"] == pct
