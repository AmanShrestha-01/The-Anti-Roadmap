"""FastAPI application factory.

Run locally with::

    uvicorn anti_roadmap_api.main:app --reload
"""

from fastapi import FastAPI

from anti_roadmap_api import __version__
from anti_roadmap_api.api.health import router as health_router
from anti_roadmap_api.core.config import Settings, get_settings


def create_app(settings: Settings | None = None) -> FastAPI:
    """Build the application. Tests pass explicit settings; production reads the env."""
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
    app.include_router(health_router)
    return app


app = create_app()
