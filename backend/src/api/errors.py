from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.responses import JSONResponse

from ..infrastructure.logging_utils import correlation_id_var, log_event

PROBLEM_MEDIA_TYPE = "application/problem+json"
ERROR_BASE_URI = "https://agrokairos.ao/errors/"
CORRELATION_HEADER = "X-Correlation-ID"

_CATALOG = {
    400: ("bad-request", "Pedido inválido", "O pedido não pôde ser interpretado."),
    404: ("not-found", "Recurso não encontrado", "O endereço pedido não existe."),
    405: ("method-not-allowed", "Método não permitido", "Este endereço não aceita esse método."),
    409: ("conflict", "Conflito", "O pedido entra em conflito com o estado atual."),
    413: ("payload-too-large", "Pedido demasiado grande", "O corpo do pedido excede o limite de 64 KB."),
    422: ("validation-error", "Dados inválidos", "Os dados enviados não são válidos."),
    429: ("rate-limit-exceeded", "Demasiados pedidos", "Excedeu o limite de pedidos. Aguarde e tente novamente."),
    500: ("internal-error", "Erro interno", "Ocorreu um erro inesperado. Tente novamente em instantes."),
}

_VALIDATION_MESSAGES = {
    "missing": "campo obrigatório",
    "int_parsing": "deve ser um número inteiro",
    "greater_than_equal": "valor abaixo do mínimo permitido",
    "less_than_equal": "valor acima do máximo permitido",
    "json_invalid": "o corpo do pedido não é um JSON válido",
    "model_attributes_type": "o corpo do pedido deve ser um objeto JSON",
    "string_type": "deve ser texto",
    "string_too_short": "texto vazio ou demasiado curto",
    "string_too_long": "texto demasiado longo",
}


class ApiError(Exception):
    def __init__(self, status: int, detail: str | None = None):
        super().__init__(detail or "")
        self.status = status
        self.detail = detail


def build_problem(status: int, instance: str, correlation_id: str, detail: str | None = None) -> dict:
    slug, title, default_detail = _CATALOG.get(status, _CATALOG[500])
    return {
        "type": f"{ERROR_BASE_URI}{slug}",
        "title": title,
        "status": status,
        "detail": detail or default_detail,
        "instance": instance,
        "correlation_id": correlation_id,
    }


def problem_response(
    status: int,
    instance: str,
    correlation_id: str,
    detail: str | None = None,
    headers: dict[str, str] | None = None,
) -> JSONResponse:
    merged = {CORRELATION_HEADER: correlation_id, **(headers or {})}
    return JSONResponse(
        build_problem(status, instance, correlation_id, detail),
        status_code=status,
        headers=merged,
        media_type=PROBLEM_MEDIA_TYPE,
    )


def _correlation_id(request: Request) -> str:
    state = request.scope.get("state") or {}
    return state.get("correlation_id") or correlation_id_var.get()


def _validation_message(error: dict) -> str:
    kind = str(error.get("type", ""))
    if kind.startswith("date"):
        return "data inválida; use o formato AAAA-MM-DD com um dia existente"
    message = _VALIDATION_MESSAGES.get(kind)
    if message:
        return message
    text = str(error.get("msg", "valor inválido"))
    return text[len("Value error, "):] if text.startswith("Value error, ") else text


def _validation_detail(errors: list[dict]) -> str:
    parts = []
    for error in errors:
        field = ".".join(str(item) for item in tuple(error.get("loc", ()))[1:])
        message = _validation_message(error)
        parts.append(f"{field}: {message}" if field else message)
    return "; ".join(parts) or _CATALOG[422][2]


async def _api_error_handler(request: Request, exc: ApiError) -> JSONResponse:
    return problem_response(exc.status, request.url.path, _correlation_id(request), exc.detail)


async def _http_exception_handler(request: Request, exc: StarletteHTTPException) -> JSONResponse:
    status = exc.status_code if exc.status_code in _CATALOG else 400
    headers = dict(exc.headers) if exc.headers else None
    return problem_response(status, request.url.path, _correlation_id(request), None, headers)


async def _validation_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    errors = exc.errors()
    status = 400 if any(error.get("type") == "json_invalid" for error in errors) else 422
    return problem_response(status, request.url.path, _correlation_id(request), _validation_detail(errors))


async def _unhandled_handler(request: Request, exc: Exception) -> JSONResponse:
    log_event(
        "unhandled_error",
        level="error",
        error_type=type(exc).__name__,
        path=request.url.path,
        correlation_id=_correlation_id(request),
    )
    return problem_response(500, request.url.path, _correlation_id(request))


def register_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(ApiError, _api_error_handler)
    app.add_exception_handler(StarletteHTTPException, _http_exception_handler)
    app.add_exception_handler(RequestValidationError, _validation_handler)
    app.add_exception_handler(Exception, _unhandled_handler)
