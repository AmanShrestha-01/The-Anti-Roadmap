"""FastAPI application factory.

Run locally with::

    uvicorn anti_roadmap_api.main:app --reload
"""

from datetime import UTC, datetime

from fastapi import FastAPI

from anti_roadmap_api import __version__
from anti_roadmap_api.api.capacity import router as capacity_router
from anti_roadmap_api.api.dependencies import Clock, Services
from anti_roadmap_api.api.errors import register_error_handlers
from anti_roadmap_api.api.health import router as health_router
from anti_roadmap_api.api.strategic_context import router as strategic_context_router
from anti_roadmap_api.core.config import Settings, get_settings
from anti_roadmap_api.core.log_redaction import install_access_log_redaction
from anti_roadmap_api.domain.repository import StrategicContextRepository
from anti_roadmap_api.infrastructure.memory_repository import InMemoryStrategicContextRepository


def _utc_now() -> datetime:
    return datetime.now(UTC)


def create_app(
    settings: Settings | None = None,
    *,
    strategic_contexts: StrategicContextRepository | None = None,
    clock: Clock | None = None,
) -> FastAPI:
    """Build the application.

    Tests pass explicit settings, storage and a fixed clock; production reads the
    environment and uses in-memory storage (Milestone 2 has no database).
    """
    resolved = settings or get_settings()
    docs_url = "/docs" if resolved.docs_enabled else None
    openapi_url = "/openapi.json" if resolved.docs_enabled else None

    app = FastAPI(
        title="The Anti-Roadmap API",
        version=__version__,
        docs_url=docs_url,
        redoc_url=None,
        openapi_url=openapi_url,
    )
    app.state.services = Services(
        strategic_contexts=strategic_contexts or InMemoryStrategicContextRepository(),
        clock=clock or _utc_now,
    )
    register_error_handlers(app)
    # Uvicorn configures logging before it imports the app, so the filter added here stays.
    install_access_log_redaction()
    app.include_router(health_router)
    app.include_router(strategic_context_router)
    app.include_router(capacity_router)
    return app


app = create_app()
