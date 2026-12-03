"""Founder intake: create, read and revise a strategic context draft, then confirm it.

Routes only translate HTTP to domain calls; the rules live in ``domain/``.
"""

from typing import Any
from uuid import UUID, uuid4

from fastapi import APIRouter, status

from anti_roadmap_api.api.dependencies import ServicesDep
from anti_roadmap_api.domain import strategic_context as domain
from anti_roadmap_api.domain.errors import ContextNotFoundError
from anti_roadmap_api.schemas.errors import ErrorResponse
from anti_roadmap_api.schemas.strategic_context import (
    ConfirmationRequest,
    StrategicContextDetailsIn,
    StrategicContextOut,
    StrategicContextUpdate,
)

router = APIRouter(prefix="/strategic-contexts", tags=["strategic context"])

# OpenAPI documentation for the error envelope on each route.
Responses = dict[int | str, dict[str, Any]]

_NOT_FOUND: Responses = {404: {"model": ErrorResponse, "description": "No context with this id."}}
_INVALID: Responses = {422: {"model": ErrorResponse, "description": "Input failed validation."}}
_CONFLICT: Responses = {
    409: {
        "model": ErrorResponse,
        "description": "Stale version, or the context is already confirmed.",
    }
}


def _load(services: ServicesDep, context_id: UUID) -> domain.StrategicContext:
    context = services.strategic_contexts.get(context_id)
    if context is None:
        raise ContextNotFoundError(context_id)
    return context


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    response_model=StrategicContextOut,
    responses=_INVALID,
)
def create_draft(body: StrategicContextDetailsIn, services: ServicesDep) -> StrategicContextOut:
    """Turn founder input into a structured draft. Nothing is confirmed yet."""
    draft = domain.new_draft(body.to_domain(), context_id=uuid4(), now=services.clock())
    services.strategic_contexts.add(draft)
    return StrategicContextOut.from_domain(draft)


@router.get(
    "/{context_id}",
    response_model=StrategicContextOut,
    responses={**_NOT_FOUND, **_INVALID},
)
def get_context(context_id: UUID, services: ServicesDep) -> StrategicContextOut:
    return StrategicContextOut.from_domain(_load(services, context_id))


@router.put(
    "/{context_id}",
    response_model=StrategicContextOut,
    responses={**_NOT_FOUND, **_INVALID, **_CONFLICT},
)
def revise_draft(
    context_id: UUID, body: StrategicContextUpdate, services: ServicesDep
) -> StrategicContextOut:
    """Replace the draft's details. Requires the version the founder was editing."""
    current = _load(services, context_id)
    revised = domain.revise_draft(
        current, body.details.to_domain(), expected_version=body.version, now=services.clock()
    )
    services.strategic_contexts.replace(revised, expected_version=current.version)
    return StrategicContextOut.from_domain(revised)


@router.post(
    "/{context_id}/confirmation",
    response_model=StrategicContextOut,
    responses={**_NOT_FOUND, **_INVALID, **_CONFLICT},
)
def confirm_context(
    context_id: UUID, body: ConfirmationRequest, services: ServicesDep
) -> StrategicContextOut:
    """Record the founder's explicit confirmation of the version they reviewed."""
    current = _load(services, context_id)
    confirmed = domain.confirm(current, expected_version=body.version, now=services.clock())
    services.strategic_contexts.replace(confirmed, expected_version=current.version)
    return StrategicContextOut.from_domain(confirmed)
