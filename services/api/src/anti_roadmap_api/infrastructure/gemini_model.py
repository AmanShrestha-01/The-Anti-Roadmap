"""``StructuredModel`` backed by Google's Gemini API (``google-genai``).

The request carries the output type as a JSON schema (``response_json_schema``) with a
JSON response type, and the reply is validated here with Pydantic, so the same rules hold
as for Groq and OpenAI. Gemini models think before answering by default; the thinking
is not requested back. Every failure becomes one of the interface's errors, with a
message that contains neither founder text nor the key. Prompts and outputs are never
logged: only the role, the configured and provider-reported model, the outcome, token
counts and duration. Each call is counted against the active run.

This adapter only ever talks to Gemini. If Gemini fails, the error goes to the founder; it
never retries the call with another provider (ADR-028, ADR-031).
"""

import logging
import time
from dataclasses import dataclass
from typing import Any

from google import genai
from google.genai import errors, types
from pydantic import BaseModel, ValidationError

from anti_roadmap_api.core.ai_metrics import AI_LOGGER, CallRecord, outcome_of, record_call
from anti_roadmap_api.core.config import ReasoningEffort
from anti_roadmap_api.orchestration.llm import (
    ModelError,
    ModelNotConfiguredError,
    ModelOutputError,
    ModelTimeoutError,
    ModelUnavailableError,
    OutputT,
    ProviderName,
)

logger = logging.getLogger(AI_LOGGER)

_CUT_OFF = {types.FinishReason.MAX_TOKENS}
_BLOCKED = {
    types.FinishReason.SAFETY,
    types.FinishReason.BLOCKLIST,
    types.FinishReason.PROHIBITED_CONTENT,
    types.FinishReason.SPII,
    types.FinishReason.RECITATION,
}


@dataclass(slots=True)
class _Usage:
    provider_model: str | None = None
    input_tokens: int | None = None
    output_tokens: int | None = None


def response_schema(output_type: type[BaseModel]) -> dict[str, Any]:
    """The JSON schema Gemini is asked to follow; Pydantic re-checks every rule."""
    return output_type.model_json_schema()


class GeminiStructuredModel:
    def __init__(
        self,
        *,
        api_key: str,
        model: str,
        reasoning_effort: ReasoningEffort,
        max_output_tokens: int,
        max_retries: int,
        client: Any | None = None,
    ) -> None:
        if not api_key:
            raise ModelNotConfiguredError("GEMINI_API_KEY is not set.")
        self._model = model
        # Gemini decides how long to think; the effort setting is kept for parity with
        # the other providers but not sent, because models differ in what they accept.
        del reasoning_effort
        self._max_output_tokens = max_output_tokens
        self._max_retries = max_retries
        # Tests pass a stand-in client with ``models.generate_content``.
        self._client = client or genai.Client(api_key=api_key)

    @property
    def name(self) -> str:
        return self._model

    @property
    def provider(self) -> ProviderName:
        return "Gemini"

    def generate(
        self,
        *,
        role: str,
        instructions: str,
        data: str,
        output_type: type[OutputT],
        timeout_seconds: float,
    ) -> OutputT:
        started = time.monotonic()
        usage = _Usage()
        try:
            parsed = self._generate(role, instructions, data, output_type, timeout_seconds, usage)
        except ModelError as exc:
            self._record(role, started, usage, ok=False, outcome=outcome_of(exc))
            raise
        self._record(role, started, usage, ok=True, outcome="ok")
        return parsed

    def _record(self, role: str, started: float, usage: _Usage, *, ok: bool, outcome: str) -> None:
        seconds = time.monotonic() - started
        record_call(
            CallRecord(
                role=role,
                seconds=seconds,
                ok=ok,
                provider_model=usage.provider_model,
                input_tokens=usage.input_tokens,
                output_tokens=usage.output_tokens,
            )
        )
        logger.info(
            "ai call role=%s provider=gemini model=%s provider_model=%s outcome=%s "
            "input_tokens=%s output_tokens=%s seconds=%.1f",
            role,
            self._model,
            usage.provider_model or "?",
            outcome,
            "?" if usage.input_tokens is None else usage.input_tokens,
            "?" if usage.output_tokens is None else usage.output_tokens,
            seconds,
        )

    def _config(
        self, instructions: str, output_type: type[BaseModel], timeout_seconds: float
    ) -> types.GenerateContentConfig:
        return types.GenerateContentConfig(
            system_instruction=instructions,
            response_mime_type="application/json",
            response_json_schema=response_schema(output_type),
            max_output_tokens=self._max_output_tokens,
            http_options=types.HttpOptions(
                timeout=int(timeout_seconds * 1000),
                retry_options=types.HttpRetryOptions(attempts=self._max_retries + 1),
            ),
        )

    def _generate(
        self,
        role: str,
        instructions: str,
        data: str,
        output_type: type[OutputT],
        timeout_seconds: float,
        usage: _Usage,
    ) -> OutputT:
        try:
            response = self._client.models.generate_content(
                model=self._model,
                contents=data,
                config=self._config(instructions, output_type, timeout_seconds),
            )
        except errors.ClientError as exc:
            raise self._client_error(role, exc) from None
        except errors.ServerError:
            raise ModelUnavailableError("Gemini returned a server error. Try again.") from None
        except errors.APIError:
            raise ModelUnavailableError("Gemini returned an error.") from None
        except Exception as exc:
            # The SDK's HTTP layer raises its own transport errors; only the class name
            # is inspected, so no request text can leak into the message.
            if "Timeout" in type(exc).__name__:
                raise ModelTimeoutError(f"The {role} call timed out.") from None
            raise ModelUnavailableError("Gemini could not be reached.") from None

        usage.provider_model = getattr(response, "model_version", None) or None
        meta = getattr(response, "usage_metadata", None)
        if meta is not None:
            usage.input_tokens = meta.prompt_token_count
            out = (meta.candidates_token_count or 0) + (meta.thoughts_token_count or 0)
            usage.output_tokens = out or None
        candidates = getattr(response, "candidates", None) or []
        if candidates:
            reason = candidates[0].finish_reason
            if reason in _CUT_OFF:
                raise ModelOutputError(f"The {role} answer was cut off before it finished.")
            if reason in _BLOCKED:
                raise ModelOutputError(f"The {role} answer was stopped by a safety filter.")
        content = getattr(response, "text", None)
        if not content:
            raise ModelOutputError(f"The {role} call returned no structured answer.")
        try:
            return output_type.model_validate_json(content)
        except ValidationError:
            raise ModelOutputError(
                f"The {role} answer did not match the expected schema."
            ) from None

    def _client_error(self, role: str, exc: errors.ClientError) -> ModelError:
        code = exc.code
        if code in (401, 403):
            return ModelUnavailableError(
                "Gemini rejected the API key. Check GEMINI_API_KEY and that the key is active."
            )
        if code == 429:
            logger.warning(
                "ai rate limited role=%s provider=gemini model=%s status=%s",
                role,
                self._model,
                exc.status or "?",
            )
            return ModelUnavailableError(
                "Gemini is rate limiting requests (free-tier limits are per minute and per "
                "day). Wait a minute and try again."
            )
        if code == 404:
            return ModelUnavailableError(f'Gemini has no model "{self._model}". Check AI_MODEL.')
        if code == 408:
            return ModelTimeoutError(f"The {role} call timed out.")
        return ModelUnavailableError(
            f'Gemini rejected the request for "{self._model}". Check that AI_MODEL supports '
            "JSON schema output."
        )
