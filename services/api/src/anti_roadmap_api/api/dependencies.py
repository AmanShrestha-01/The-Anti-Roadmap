"""Request-scoped access to the services ``create_app`` wired in."""

from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime
from typing import Annotated

from fastapi import Depends, Request

from anti_roadmap_api.domain.repository import StrategicContextRepository

Clock = Callable[[], datetime]


@dataclass(frozen=True, slots=True)
class Services:
    """Everything the routers need that is not part of the request itself."""

    strategic_contexts: StrategicContextRepository
    clock: Clock


def get_services(request: Request) -> Services:
    services: Services = request.app.state.services
    return services


ServicesDep = Annotated[Services, Depends(get_services)]
