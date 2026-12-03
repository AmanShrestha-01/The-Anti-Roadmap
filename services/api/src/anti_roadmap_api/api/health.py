"""Liveness endpoint used by local checks, CI and future deployment probes."""

from fastapi import APIRouter

from anti_roadmap_api import __version__
from anti_roadmap_api.schemas.health import HealthResponse

SERVICE_NAME = "anti-roadmap-api"

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    """Report that the process is up. It checks no external dependencies yet."""
    return HealthResponse(status="ok", service=SERVICE_NAME, version=__version__)
