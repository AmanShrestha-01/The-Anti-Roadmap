"""Typed runtime configuration loaded from environment variables.

Only settings that Milestone 1 actually uses live here. Secrets (model API keys,
database URLs) will be added in later milestones and must only ever come from the
environment, never from source code.
"""

from functools import lru_cache
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict

Environment = Literal["development", "test", "production"]


class Settings(BaseSettings):
    """Application settings. Environment variables use the ``API_`` prefix."""

    model_config = SettingsConfigDict(env_prefix="API_", extra="ignore")

    env: Environment = "development"

    @property
    def docs_enabled(self) -> bool:
        """Interactive OpenAPI docs are a development aid, not a production surface."""
        return self.env != "production"


@lru_cache
def get_settings() -> Settings:
    """Return the process-wide settings instance."""
    return Settings()
