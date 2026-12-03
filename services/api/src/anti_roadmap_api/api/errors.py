"""Map validation and domain errors to the shared JSON error envelope.

Error bodies name the failing field and the reason but never echo submitted values, so
founder input does not leak into logs or proxies that record error responses. Unknown
keys are submitted input too: they are named only when they look like a field name, and
the number and length of reported problems are bounded.
"""

import re
from collections.abc import Sequence
from decimal import Decimal
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from anti_roadmap_api.domain.errors import (
    AlreadyConfirmedError,
    ContextNotConfirmedError,
    ContextNotFoundError,
    RuleViolationError,
    VersionConflictError,
)
from anti_roadmap_api.schemas.errors import ErrorBody, ErrorCode, ErrorResponse, FieldError

# Request bodies that wrap the details (updates) report paths relative to the details.
_LOCATION_PREFIXES = ("body", "details")

# A path segment is echoed only if it looks like a field name; anything else (free text,
# very long keys) is replaced, so a key cannot be used to smuggle founder text back out.
_SAFE_SEGMENT = re.compile(r"[A-Za-z_][A-Za-z0-9_]{0,63}")
UNRECOGNISED_FIELD = "(unrecognised field)"
# Enough to report every field of a real form; a body with thousands of bad keys gets a
# bounded response instead of one entry per key.
MAX_FIELD_ERRORS = 20
MAX_MESSAGE_LENGTH = 200

_FRIENDLY_MESSAGES = {
    "missing": "This field is required.",
    "string_too_short": "This field is required.",
    "int_type": "Enter a whole number.",
    "int_parsing": "Enter a whole number.",
    "int_from_float": "Enter a whole number.",
    "date_from_datetime_parsing": "Enter a date as YYYY-MM-DD.",
    "date_parsing": "Enter a date as YYYY-MM-DD.",
    "extra_forbidden": "This field is not allowed.",
    "json_invalid": "The request body is not valid JSON.",
    "uuid_parsing": "This is not a valid id.",
    "uuid_type": "This is not a valid id.",
    "multiple_of": "Use quarter hours, for example 1.5 or 2.25.",
    "string_pattern_mismatch": "Use letters, digits, hyphens or underscores.",
}


def _expect[E: Exception](exc: Exception, kind: type[E]) -> E:
    """Narrow the handler argument; Starlette types every handler as taking Exception."""
    if not isinstance(exc, kind):
        raise TypeError(f"Handler for {kind.__name__} received {type(exc).__name__}")
    return exc


def _segment(part: int | str) -> str:
    if isinstance(part, int):
        return str(part)
    return part if _SAFE_SEGMENT.fullmatch(part) else UNRECOGNISED_FIELD


def _field_path(location: Sequence[int | str]) -> str:
    parts = list(location)
    while parts and parts[0] in _LOCATION_PREFIXES:
        parts.pop(0)
    return ".".join(_segment(part) for part in parts) or "body"


# Limits come from the schema (Pydantic's ``ctx``), never from the submitted value.
_LIMIT_MESSAGES = {
    "greater_than_equal": ("ge", "Enter {} or more."),
    "less_than_equal": ("le", "Enter {} or less."),
    "string_too_long": ("max_length", "Use at most {} characters."),
    "too_long": ("max_length", "Enter at most {} items."),
}


def _limit_message(error: dict[str, Any]) -> str | None:
    rule = _LIMIT_MESSAGES.get(str(error.get("type")))
    ctx = error.get("ctx")
    if rule is None or not isinstance(ctx, dict):
        return None
    limit = ctx.get(rule[0])
    if isinstance(limit, bool) or not isinstance(limit, int | float | Decimal):
        return None
    return rule[1].format(limit)


def _message(error: dict[str, Any]) -> str:
    friendly = _FRIENDLY_MESSAGES.get(str(error.get("type"))) or _limit_message(error)
    message = friendly if friendly is not None else str(error.get("msg", "Invalid value."))
    return message[:MAX_MESSAGE_LENGTH]


def _bounded(fields: list[FieldError]) -> list[FieldError]:
    """Drop repeats (for example several unrecognised keys) and cap the list."""
    unique = list(dict.fromkeys(fields))
    return unique[:MAX_FIELD_ERRORS]


def _envelope(
    status_code: int, code: ErrorCode, message: str, fields: list[FieldError] | None = None
) -> JSONResponse:
    body = ErrorResponse(error=ErrorBody(code=code, message=message, fields=fields or []))
    return JSONResponse(status_code=status_code, content=body.model_dump(mode="json"))


async def _request_validation(_: Request, exc: Exception) -> JSONResponse:
    fields = [
        FieldError(field=_field_path(error.get("loc", ())), message=_message(error))
        for error in _expect(exc, RequestValidationError).errors()
    ]
    return _envelope(422, "validation_error", "Some fields need attention.", _bounded(fields))


async def _rule_violation(_: Request, exc: Exception) -> JSONResponse:
    problems = _expect(exc, RuleViolationError).problems
    fields = [FieldError(field=p.field, message=p.message) for p in problems]
    return _envelope(422, "validation_error", "Some fields need attention.", fields)


async def _not_found(_: Request, exc: Exception) -> JSONResponse:
    return _envelope(404, "not_found", "This strategic context does not exist.")


async def _version_conflict(_: Request, exc: Exception) -> JSONResponse:
    return _envelope(
        409,
        "version_conflict",
        "This strategic context changed since you loaded it. Reload it and review the latest "
        "version.",
    )


async def _not_confirmed(_: Request, exc: Exception) -> JSONResponse:
    return _envelope(
        409,
        "context_not_confirmed",
        "Confirm this strategic context before assessing commitments against it.",
    )


async def _already_confirmed(_: Request, exc: Exception) -> JSONResponse:
    return _envelope(409, "already_confirmed", "This strategic context is already confirmed.")


async def _http_error(_: Request, exc: Exception) -> JSONResponse:
    http_exc = _expect(exc, StarletteHTTPException)
    response = _envelope(http_exc.status_code, "http_error", str(http_exc.detail))
    if http_exc.headers:
        response.headers.update(http_exc.headers)
    return response


def register_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(RequestValidationError, _request_validation)
    # Covers ContextValidationError and CommitmentValidationError.
    app.add_exception_handler(RuleViolationError, _rule_violation)
    app.add_exception_handler(ContextNotFoundError, _not_found)
    app.add_exception_handler(VersionConflictError, _version_conflict)
    app.add_exception_handler(AlreadyConfirmedError, _already_confirmed)
    app.add_exception_handler(ContextNotConfirmedError, _not_confirmed)
    app.add_exception_handler(StarletteHTTPException, _http_error)
