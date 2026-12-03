"""Tests for configuration loading and environment-dependent behaviour."""

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from anti_roadmap_api.core.config import Settings
from anti_roadmap_api.main import create_app


def test_settings_default_to_development(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("API_ENV", raising=False)

    assert Settings().env == "development"


def test_settings_read_prefixed_environment_variable(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("API_ENV", "production")

    assert Settings().env == "production"


def test_settings_reject_unknown_environment(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("API_ENV", "staging-typo")

    with pytest.raises(ValidationError):
        Settings()


def test_docs_available_outside_production() -> None:
    with TestClient(create_app(Settings(env="development"))) as client:
        assert client.get("/docs").status_code == 200
        assert client.get("/openapi.json").status_code == 200


def test_docs_disabled_in_production() -> None:
    with TestClient(create_app(Settings(env="production"))) as client:
        assert client.get("/docs").status_code == 404
        assert client.get("/openapi.json").status_code == 404
        assert client.get("/health").status_code == 200
