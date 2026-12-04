"""Request-scoped access to the services ``create_app`` wired in."""

from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import datetime
from typing import Annotated

from fastapi import Depends, Request

from anti_roadmap_api.domain.repository import StrategicContextRepository
from anti_roadmap_api.infrastructure.review_store import InMemoryReviewStore
from anti_roadmap_api.orchestration.llm import StructuredModel
from anti_roadmap_api.orchestration.review.session import ReviewStore

Clock = Callable[[], datetime]


@dataclass(frozen=True, slots=True)
class ReviewLimits:
    call_timeout_seconds: float
    deadline_seconds: float
    # One Monday Sort step (a time guess or a sort), retry included. Below the web's 100 s
    # wait (PLAN_TIMEOUT_MS in apps/web), so the API's own "took too long" answer arrives.
    plan_deadline_seconds: float = 80.0
    # Attempts the model client makes per call (1 + its own retries on timeouts, rate
    # limits and server errors), so a step's budget leaves room for every attempt.
    model_attempts: int = 2


@dataclass(frozen=True, slots=True)
class Services:
    """Everything the routers need that is not part of the request itself."""

    strategic_contexts: StrategicContextRepository
    clock: Clock
    # None when no model API key is configured: the AI review then answers 503.
    reasoning_model: StructuredModel | None = None
    review_limits: ReviewLimits = ReviewLimits(call_timeout_seconds=40.0, deadline_seconds=150.0)
    # Reviews with their challenges and decisions: in memory, lost on restart (3.2, 3.3).
    reviews: ReviewStore = field(default_factory=InMemoryReviewStore)


def get_services(request: Request) -> Services:
    services: Services = request.app.state.services
    return services


ServicesDep = Annotated[Services, Depends(get_services)]
