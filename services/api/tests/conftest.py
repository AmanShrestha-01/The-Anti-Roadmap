"""Shared pytest fixtures."""

from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from anti_roadmap_api.core.config import Settings
from anti_roadmap_api.main import create_app


@pytest.fixture
def client() -> Iterator[TestClient]:
    app = create_app(Settings(env="test"))
    with TestClient(app) as test_client:
        yield test_client
