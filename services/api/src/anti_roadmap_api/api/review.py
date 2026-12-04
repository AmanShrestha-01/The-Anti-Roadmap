"""AI initiative review: four LangGraph roles over the deterministic capacity facts.

Read-only like the capacity check: nothing is stored or changed, and the response is a
proposal awaiting a founder decision that this milestone does not record.
"""

from uuid import UUID

from fastapi import APIRouter

from anti_roadmap_api.api.dependencies import ServicesDep
from anti_roadmap_api.core.ai_metrics import metered_run
from anti_roadmap_api.domain.capacity import CommitmentStatus
from anti_roadmap_api.domain.errors import (
    ContextNotConfirmedError,
    ContextNotFoundError,
    VersionConflictError,
)
from anti_roadmap_api.domain.strategic_context import ContextStatus
from anti_roadmap_api.orchestration.llm import ModelNotConfiguredError
from anti_roadmap_api.orchestration.review.graph import ReviewRequest, run_review
from anti_roadmap_api.schemas.errors import ErrorResponse
from anti_roadmap_api.schemas.review import InitiativeReviewOut, InitiativeReviewRequest

router = APIRouter(prefix="/strategic-contexts", tags=["reviews"])


@router.post(
    "/{context_id}/initiative-reviews",
    response_model=InitiativeReviewOut,
    responses={
        404: {"model": ErrorResponse, "description": "No context with this id."},
        409: {
            "model": ErrorResponse,
            "description": "The context is not confirmed, or its version differs.",
        },
        422: {"model": ErrorResponse, "description": "Input failed validation."},
        502: {
            "model": ErrorResponse,
            "description": "The model failed, or its answer failed validation.",
        },
        503: {"model": ErrorResponse, "description": "No model API key is configured."},
        504: {"model": ErrorResponse, "description": "The review ran out of time."},
    },
)
def review_initiative(
    context_id: UUID, body: InitiativeReviewRequest, services: ServicesDep
) -> InitiativeReviewOut:
    """Review one proposed initiative and return an AI recommendation. Stores nothing.

    A plain ``def``: FastAPI runs it in a worker thread, so the blocking model calls do
    not hold up other requests.
    """
    context = services.strategic_contexts.get(context_id)
    if context is None:
        raise ContextNotFoundError(context_id)
    # Context problems are reported before anything costs a model call.
    if context.status is not ContextStatus.CONFIRMED:
        raise ContextNotConfirmedError(context.id)
    if context.version != body.context_version:
        raise VersionConflictError(expected=body.context_version, current=context.version)
    model = services.reasoning_model
    if model is None:
        raise ModelNotConfiguredError("OPENAI_API_KEY is not set.")

    request = ReviewRequest(
        context=context,
        expected_version=body.context_version,
        week=body.week,
        existing=tuple(c.to_domain(CommitmentStatus.COMMITTED) for c in body.existing),
        initiative=body.initiative.to_domain(),
    )
    with metered_run("initiative_review", model.name) as run:
        result = run_review(
            request,
            model,
            call_timeout_seconds=services.review_limits.call_timeout_seconds,
            deadline_seconds=services.review_limits.deadline_seconds,
        )
        run.details["verdict"] = result.recommendation.verdict
    return InitiativeReviewOut.from_result(result)
