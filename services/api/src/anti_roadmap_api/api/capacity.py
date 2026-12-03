"""Capacity assessment: what a proposed commitment would do to a confirmed week.

The route loads the confirmed strategic context, hands everything to the pure domain
function and maps the result. It stores nothing and changes nothing (ADR-020).
"""

from uuid import UUID

from fastapi import APIRouter

from anti_roadmap_api.api.dependencies import ServicesDep
from anti_roadmap_api.domain import capacity as domain
from anti_roadmap_api.domain.capacity import CommitmentStatus
from anti_roadmap_api.domain.errors import ContextNotFoundError
from anti_roadmap_api.schemas.capacity import CapacityAssessmentOut, CapacityAssessmentRequest
from anti_roadmap_api.schemas.errors import ErrorResponse

router = APIRouter(prefix="/strategic-contexts", tags=["capacity"])


@router.post(
    "/{context_id}/capacity-assessments",
    response_model=CapacityAssessmentOut,
    responses={
        404: {"model": ErrorResponse, "description": "No context with this id."},
        409: {
            "model": ErrorResponse,
            "description": "The context is not confirmed, or its version differs.",
        },
        422: {"model": ErrorResponse, "description": "Input failed validation."},
    },
)
def assess_capacity(
    context_id: UUID, body: CapacityAssessmentRequest, services: ServicesDep
) -> CapacityAssessmentOut:
    """Calculate capacity facts for one proposal. Returns no verdict and stores nothing."""
    context = services.strategic_contexts.get(context_id)
    if context is None:
        raise ContextNotFoundError(context_id)
    assessment = domain.assess_capacity(
        context,
        expected_context_version=body.context_version,
        week=body.week,
        existing=[c.to_domain(CommitmentStatus.COMMITTED) for c in body.existing],
        proposal=body.proposal.to_domain(CommitmentStatus.PROPOSED),
    )
    return CapacityAssessmentOut.from_domain(assessment)
