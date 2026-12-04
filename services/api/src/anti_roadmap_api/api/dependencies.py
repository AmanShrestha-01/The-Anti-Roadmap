"""Request-scoped access to the services ``create_app`` wired in."""

from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime
from typing import Annotated

from fastapi import Depends, Request

from anti_roadmap_api.domain.repository import StrategicContextRepository
from anti_roadmap_api.orchestration.llm import StructuredModel

Clock = Callable[[], datetime]


@dataclass(frozen=True, slots=True)
class ReviewLimits:
    call_timeout_seconds: float
    deadline_seconds: float


@dataclass(frozen=True, slots=True)
class Services:
    """Everything the routers need that is not part of the request itself."""

    strategic_contexts: StrategicContextRepository
    clock: Clock
    # None when no model API key is configured: the AI review then answers 503.
    reasoning_model: StructuredModel | None = None
    review_limits: ReviewLimits = ReviewLimits(call_timeout_seconds=40.0, deadline_seconds=150.0)


def get_services(request: Request) -> Services:
    services: Services = request.app.state.services
    return services


ServicesDep = Annotated[Services, Depends(get_services)]
