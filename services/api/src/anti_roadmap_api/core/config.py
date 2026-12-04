"""Typed runtime configuration loaded from environment variables.

Secrets (the model API key) only ever come from the environment, never from source code,
and are held as ``SecretStr`` so they do not appear in reprs or logs.
"""

from functools import lru_cache
from typing import Literal

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

Environment = Literal["development", "test", "production"]
LogLevel = Literal["DEBUG", "INFO", "WARNING", "ERROR"]
ReasoningEffort = Literal["none", "low", "medium", "high"]

# A cost-efficient GPT model with Structured Outputs support (see ADR-023). Override with
# API_REVIEW_MODEL, for example "gpt-5.4-mini".
DEFAULT_REVIEW_MODEL = "gpt-6-luna"


class Settings(BaseSettings):
    """Application settings. Environment variables use the ``API_`` prefix.

    The OpenAI key is the exception: it is read from ``OPENAI_API_KEY``, the name the
    provider documents. Without it the AI review endpoint reports that it is not
    configured; every other endpoint works as before.
    """

    model_config = SettingsConfigDict(env_prefix="API_", extra="ignore")

    env: Environment = "development"
    # The app's own log lines, including per-call and per-run AI metrics at INFO.
    log_level: LogLevel = "INFO"

    openai_api_key: SecretStr | None = Field(default=None, validation_alias="OPENAI_API_KEY")
    review_model: str = Field(default=DEFAULT_REVIEW_MODEL, min_length=1, max_length=100)
    review_reasoning_effort: ReasoningEffort = "low"
    # Per model call. A review makes five calls (more if a draft is revised once).
    review_call_timeout_seconds: float = Field(default=40.0, gt=0, le=120)
    # The whole review must finish within this budget; later calls get what is left.
    review_deadline_seconds: float = Field(default=150.0, gt=0, le=300)
    # SDK-level retries for rate limits, connection errors and 5xx responses.
    review_max_retries: int = Field(default=1, ge=0, le=3)
    # Includes reasoning tokens for reasoning models.
    review_max_output_tokens: int = Field(default=4000, ge=500, le=16000)

    @property
    def docs_enabled(self) -> bool:
        """Interactive OpenAPI docs are a development aid, not a production surface."""
        return self.env != "production"

    @property
    def ai_configured(self) -> bool:
        return self.openai_api_key is not None and bool(
            self.openai_api_key.get_secret_value().strip()
        )


@lru_cache
def get_settings() -> Settings:
    """Return the process-wide settings instance."""
    return Settings()
