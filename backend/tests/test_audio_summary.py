from fastapi.testclient import TestClient
from main import app
from src.rag_service import get_rag_service

client = TestClient(app)


def test_audio_summary_endpoint_returns_clean_speech_and_caches_identical_inputs():
    rag = get_rag_service()
    rag._audio_summary_cache.clear()

    payload = {
        "provincia": "Huambo",
        "municipio": "Caála",
        "cultura": "Milho",
        "data_consulta": "2026-11-15",
        "lang": "pt",
    }

    res1 = client.post("/api/v1/audio-summary", json=payload)
    assert res1.status_code == 200
    body1 = res1.json()
    assert isinstance(body1["resumo_audio"], str)
    assert len(body1["resumo_audio"]) > 20
    assert "**" not in body1["resumo_audio"]
    assert body1["cache_key"] == "huambo|caala|milho|2026-11-15|pt"

    # Calling again with identical values (even different casing/spacing) returns identical text
    res2 = client.post(
        "/api/v1/audio-summary",
        json={
            "provincia": "huambo",
            "municipio": " caala ",
            "cultura": "milho",
            "data_consulta": "2026-11-15",
            "lang": "pt",
        },
    )
    assert res2.status_code == 200
    body2 = res2.json()
    assert body2["resumo_audio"] == body1["resumo_audio"]
    assert body2["cache_key"] == body1["cache_key"]
