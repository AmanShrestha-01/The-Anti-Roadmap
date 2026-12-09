"""Typed runtime configuration loaded from environment variables.

Secrets (the model API keys) only ever come from the environment, never from source code,
and are held as ``SecretStr`` so they do not appear in reprs or logs.
"""

from functools import lru_cache
from typing import Literal

from pydantic import Field, SecretStr, ValidationInfo, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

Environment = Literal["development", "test", "production"]
LogLevel = Literal["DEBUG", "INFO", "WARNING", "ERROR"]
ReasoningEffort = Literal["none", "low", "medium", "high"]
AiProvider = Literal["openai", "groq", "gemini"]
# memory: one long-running process (local, a single container). blob: Vercel Blob, for
# serverless hosts where requests may reach different instances (ADR-036).
Storage = Literal["memory", "blob"]

# A cost-efficient GPT model with Structured Outputs support (see ADR-023). Override with
# AI_MODEL (or the older API_REVIEW_MODEL), for example "gpt-5.4-mini".
DEFAULT_REVIEW_MODEL = "gpt-6-luna"
# An open-weight model Groq serves with strict, schema-constrained JSON (ADR-028).
DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b"
# Fast enough for the five-call sort: each call takes seconds, where gemini-3.8-flash
# missed a 90-second deadline on one call (ADR-032). A larger model can be chosen with
# AI_MODEL.
DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"
# Asked when the main Gemini model answers "busy" (ADR-038): another model has its own
# capacity and its own free-tier quota. Same provider and key; never another provider.
DEFAULT_GEMINI_BACKUP_MODELS = ("gemini-3.6-flash",)


class Settings(BaseSettings):
    """Application settings. Environment variables use the ``API_`` prefix.

    The AI settings are the exception, read under the names the providers document:
    ``AI_PROVIDER`` (openai, groq or gemini), ``AI_MODEL``, ``GROQ_API_KEY``,
    ``GEMINI_API_KEY`` and ``OPENAI_API_KEY``. Only the selected provider's key is ever
    used: if it is missing, the AI endpoints report that they are not configured, even
    when another provider's key is set. There is no automatic fallback from one provider to another.
    """

    model_config = SettingsConfigDict(env_prefix="API_", extra="ignore")

    env: Environment = "development"
    # The app's own log lines, including per-call and per-run AI metrics at INFO.
    log_level: LogLevel = "INFO"

    storage: Storage = "memory"

    # Unset: Groq when GROQ_API_KEY is set, otherwise OpenAI (the behaviour before Groq).
    ai_provider: AiProvider | None = Field(default=None, validation_alias="AI_PROVIDER")
    # Unset: the provider's default (DEFAULT_GROQ_MODEL, DEFAULT_GEMINI_MODEL, or
    # review_model for OpenAI).
    ai_model: str | None = Field(
        default=None, min_length=1, max_length=100, validation_alias="AI_MODEL"
    )
    # Comma-separated Gemini models to ask when the main one is busy. Unset: the default
    # backups; empty ("AI_BACKUP_MODELS=") turns the hand-over off.
    ai_backup_models: str | None = Field(
        default=None, max_length=300, validation_alias="AI_BACKUP_MODELS"
    )
    groq_api_key: SecretStr | None = Field(default=None, validation_alias="GROQ_API_KEY")
    gemini_api_key: SecretStr | None = Field(default=None, validation_alias="GEMINI_API_KEY")
    openai_api_key: SecretStr | None = Field(default=None, validation_alias="OPENAI_API_KEY")
    # The OpenAI model when AI_MODEL is not set (API_REVIEW_MODEL, kept for existing setups).
    review_model: str = Field(default=DEFAULT_REVIEW_MODEL, min_length=1, max_length=100)
    # Medium: the agents must reason, not just restate (ADR-031).
    review_reasoning_effort: ReasoningEffort = "medium"
    # Per model call. A review makes five calls (more if a draft is revised once).
    review_call_timeout_seconds: float = Field(default=60.0, gt=0, le=120)
    # The whole review must finish within this budget; later calls get what is left.
    review_deadline_seconds: float = Field(default=240.0, gt=0, le=300)
    # SDK-level retries for rate limits, connection errors and 5xx responses. Three, with
    # growing waits: a short provider overload should not end a five-call sort.
    review_max_retries: int = Field(default=3, ge=0, le=3)
    # Includes reasoning tokens for reasoning models.
    review_max_output_tokens: int = Field(default=8000, ge=500, le=16000)

    @property
    def docs_enabled(self) -> bool:
        """Interactive OpenAPI docs are a development aid, not a production surface."""
        return self.env != "production"

    @field_validator("ai_provider", "ai_model", mode="before")
    @classmethod
    def _blank_is_unset(cls, value: object, info: ValidationInfo) -> object:
        # "AI_PROVIDER=" in a .env means "not chosen"; "Groq" means "groq".
        if not isinstance(value, str):
            return value
        value = value.strip()
        if info.field_name == "ai_provider":
            value = value.lower()
        return value or None

    @property
    def provider(self) -> AiProvider:
        if self.ai_provider is not None:
            return self.ai_provider
        # Free tiers first (the hackathon runs on free models): Gemini's free tier fits a
        # whole sort; Groq's free token rate is too small for it; OpenAI is paid.
        if _secret(self.gemini_api_key):
            return "gemini"
        return "groq" if _secret(self.groq_api_key) else "openai"

    @property
    def model(self) -> str:
        if self.ai_model is not None:
            return self.ai_model
        if self.provider == "groq":
            return DEFAULT_GROQ_MODEL
        if self.provider == "gemini":
            return DEFAULT_GEMINI_MODEL
        return self.review_model

    @property
    def backup_models(self) -> tuple[str, ...]:
        """Gemini models to ask when the main one is busy; none for other providers."""
        if self.provider != "gemini":
            return ()
        if self.ai_backup_models is None:
            listed: tuple[str, ...] = DEFAULT_GEMINI_BACKUP_MODELS
        else:
            listed = tuple(m.strip() for m in self.ai_backup_models.split(",") if m.strip())
        main = self.model.removeprefix("gemini/")
        return tuple(m for m in dict.fromkeys(listed) if m.removeprefix("gemini/") != main)

    @property
    def api_key(self) -> str | None:
        """The selected provider's key, stripped; never the other provider's."""
        keys = {
            "groq": self.groq_api_key,
            "gemini": self.gemini_api_key,
            "openai": self.openai_api_key,
        }
        return _secret(keys[self.provider])

    @property
    def ai_configured(self) -> bool:
        return self.api_key is not None


def _secret(value: SecretStr | None) -> str | None:
    if value is None:
        return None
    return value.get_secret_value().strip() or None


@lru_cache
def get_settings() -> Settings:
    """Return the process-wide settings instance."""
    return Settings()
