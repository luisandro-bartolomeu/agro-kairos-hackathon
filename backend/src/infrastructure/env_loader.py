import os
import threading
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[2]
REPO_DIR = BACKEND_DIR.parent

_loaded = False
_lock = threading.Lock()


def _candidates() -> list[Path]:
    explicit = os.getenv("ENV_FILE", "").strip()
    if explicit:
        return [Path(explicit)]
    return [BACKEND_DIR / ".env", REPO_DIR / ".env"]


def _parse_line(line: str) -> tuple[str, str] | None:
    text = line.strip()
    if not text or text.startswith("#") or "=" not in text:
        return None
    if text.startswith("export "):
        text = text[len("export "):].lstrip()
    key, value = text.split("=", 1)
    key = key.strip()
    value = value.strip()
    if len(value) >= 2 and value[0] == value[-1] and value[0] in ("'", '"'):
        value = value[1:-1]
    elif " #" in value:
        value = value.split(" #", 1)[0].rstrip()
    return (key, value) if key else None


def _read(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    try:
        content = path.read_text(encoding="utf-8-sig")
    except OSError:
        return values
    for line in content.splitlines():
        parsed = _parse_line(line)
        if parsed:
            values[parsed[0]] = parsed[1]
    return values


def load_env() -> list[str]:
    global _loaded
    with _lock:
        if _loaded:
            return []
        _loaded = True
        applied: list[str] = []
        for path in _candidates():
            for key, value in _read(path).items():
                if key not in os.environ and value != "":
                    os.environ[key] = value
                    applied.append(key)
        return applied
