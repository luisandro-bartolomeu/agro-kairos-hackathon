import importlib
import json
import logging
import socket
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

DEFAULT_IP = "203.0.113.77"
OTHER_IP = "198.51.100.9"

VALID_BODY = {
    "provincia": "Huambo",
    "municipio": "Caála",
    "cultura": "Milho",
    "data_consulta": "2026-11-15",
    "lang": "pt",
}

LLM_ENV_KEYS = ("GEMINI_API_KEY", "OPENAI_API_KEY", "GOOGLE_API_KEY", "LLM_API_KEY")
_LOOPBACK = {"127.0.0.1", "::1", "localhost", "0.0.0.0", ""}


def _host_of(address):
    if isinstance(address, (tuple, list)) and address:
        return str(address[0])
    return ""


@pytest.fixture(autouse=True)
def offline_environment(monkeypatch):
    for key in LLM_ENV_KEYS:
        monkeypatch.delenv(key, raising=False)
    monkeypatch.setenv("OFFLINE_MODE", "true")

    real_connect = socket.socket.connect
    real_create_connection = socket.create_connection

    def guarded_connect(self, address):
        if _host_of(address) not in _LOOPBACK:
            raise OSError("Rede externa desativada durante os testes (modo offline).")
        return real_connect(self, address)

    def guarded_create_connection(address, *args, **kwargs):
        if _host_of(address) not in _LOOPBACK:
            raise OSError("Rede externa desativada durante os testes (modo offline).")
        return real_create_connection(address, *args, **kwargs)

    monkeypatch.setattr(socket.socket, "connect", guarded_connect)
    monkeypatch.setattr(socket, "create_connection", guarded_create_connection)
    yield


def _build_app():
    module = importlib.import_module("src.main")
    factory = getattr(module, "create_app", None)
    if callable(factory):
        return factory()
    module = importlib.reload(module)
    return module.app


@pytest.fixture
def app():
    return _build_app()


@pytest.fixture
def make_client(app):
    clients = []

    def factory(ip: str = DEFAULT_IP) -> TestClient:
        client = TestClient(app, client=(ip, 50000), raise_server_exceptions=False)
        clients.append(client)
        return client

    yield factory
    for client in clients:
        client.close()


@pytest.fixture
def client(make_client):
    return make_client(DEFAULT_IP)


CLIENT_SIDE_LOGGERS = ("httpx", "httpcore")


@pytest.fixture
def captured_logs(caplog, capsys):
    caplog.set_level(logging.DEBUG)
    for name in CLIENT_SIDE_LOGGERS:
        logging.getLogger(name).setLevel(logging.WARNING)
    chunks = []

    def read() -> str:
        captured = capsys.readouterr()
        chunks.append(captured.out)
        chunks.append(captured.err)
        server_records = [
            record.getMessage()
            for record in caplog.records
            if not record.name.startswith(CLIENT_SIDE_LOGGERS)
        ]
        return "\n".join(server_records) + "".join(chunks)

    return read


def body(**overrides) -> dict:
    return {**VALID_BODY, **overrides}


def iter_strings(value):
    if isinstance(value, str):
        yield value
    elif isinstance(value, dict):
        for item in value.values():
            yield from iter_strings(item)
    elif isinstance(value, (list, tuple)):
        for item in value:
            yield from iter_strings(item)


def find_dicts(value, predicate):
    if isinstance(value, dict):
        if predicate(value):
            yield value
        for item in value.values():
            yield from find_dicts(item, predicate)
    elif isinstance(value, (list, tuple)):
        for item in value:
            yield from find_dicts(item, predicate)


def as_text(value) -> str:
    return json.dumps(value, ensure_ascii=False)
