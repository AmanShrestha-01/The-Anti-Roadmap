"""AI initiative review (3.1), founder challenge and reconsideration (3.2), and the
founder's final decision (3.3).

The review is a proposal. It is kept in memory under a review id, so the founder can
challenge it (a bounded LangGraph reconsideration) and then record their own decision.
Nothing here changes the strategic context or any commitment, and everything is lost
when the API restarts.
"""

from collections.abc import Callable
from dataclasses import replace
from datetime import datetime
from uuid import UUID, uuid4

from fastapi import APIRouter

from anti_roadmap_api.api.dependencies import Services, ServicesDep
from anti_roadmap_api.core.ai_metrics import answered_by, metered_run
from anti_roadmap_api.domain.capacity import CommitmentStatus
from anti_roadmap_api.domain.decision import FounderDecision, check_decision, follows_ai
from anti_roadmap_api.domain.errors import (
    ContextNotConfirmedError,
    ContextNotFoundError,
    VersionConflictError,
)
from anti_roadmap_api.domain.strategic_context import ContextStatus, StrategicContext
from anti_roadmap_api.orchestration.llm import ModelNotConfiguredError, StructuredModel
from anti_roadmap_api.orchestration.review.graph import ReviewRequest, run_review
from anti_roadmap_api.orchestration.review.reconsider import Challenge, run_reconsideration
from anti_roadmap_api.orchestration.review.session import ReviewSession
from anti_roadmap_api.schemas.errors import ErrorResponse
from anti_roadmap_api.schemas.review import InitiativeReviewOut, InitiativeReviewRequest
from anti_roadmap_api.schemas.review_session import (
    ChallengeRequest,
    DecisionRequest,
    ReviewSessionOut,
)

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
    """Review one proposed initiative and return an AI recommendation, kept in memory
    under ``review_id`` for a challenge and a decision. Changes nothing.

    A plain ``def``: FastAPI runs it in a worker thread, so the blocking model calls do
    not hold up other requests.
    """
    context = _confirmed_context(services, context_id, body.context_version)
    model = _model(services)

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
    result = replace(result, model=answered_by(run, result.model))
    review_id = uuid4()
    services.reviews.add(ReviewSession(id=review_id, request=request, review=result))
    return InitiativeReviewOut.from_result(result, review_id=review_id)


def _confirmed_context(services: Services, context_id: UUID, version: int) -> StrategicContext:
    """Context problems are reported before anything costs a model call."""
    context = services.strategic_contexts.get(context_id)
    if context is None:
        raise ContextNotFoundError(context_id)
    if context.status is not ContextStatus.CONFIRMED:
        raise ContextNotConfirmedError(context.id)
    if context.version != version:
        raise VersionConflictError(expected=version, current=context.version)
    return context


def _model(services: Services) -> StructuredModel:
    if services.reasoning_model is None:
        raise ModelNotConfiguredError("No AI provider key is set.")
    return services.reasoning_model


def _same_version(session: ReviewSession, version: int) -> None:
    if session.request.expected_version != version:
        raise VersionConflictError(expected=version, current=session.request.expected_version)


_SESSION_ERRORS: dict[int | str, dict[str, object]] = {
    404: {
        "model": ErrorResponse,
        "description": "No such context or review (or the API restarted).",
    },
    409: {
        "model": ErrorResponse,
        "description": "Context version differs, a decision is recorded, a challenge is "
        "running, or the challenge limit is reached.",
    },
    422: {"model": ErrorResponse, "description": "Input failed validation."},
}


@router.get(
    "/{context_id}/initiative-reviews/{review_id}",
    response_model=ReviewSessionOut,
    responses={404: _SESSION_ERRORS[404]},
)
def get_review_session(
    context_id: UUID, review_id: UUID, services: ServicesDep
) -> ReviewSessionOut:
    """The review with its challenges and decision, to restore the page. No model call."""
    return ReviewSessionOut.from_session(services.reviews.get(context_id, review_id))


@router.post(
    "/{context_id}/initiative-reviews/{review_id}/reconsiderations",
    response_model=ReviewSessionOut,
    responses={
        **_SESSION_ERRORS,
        502: {
            "model": ErrorResponse,
            "description": "The model failed, or its answer failed validation.",
        },
        503: {"model": ErrorResponse, "description": "No model API key is configured."},
        504: {"model": ErrorResponse, "description": "The reconsideration ran out of time."},
    },
)
def reconsider_review(
    context_id: UUID, review_id: UUID, body: ChallengeRequest, services: ServicesDep
) -> ReviewSessionOut:
    """Weigh the founder's counterevidence and return a revised or unchanged proposal.

    The original request, capacity assessment and recommendation come from the stored
    session, never from the client. A failed run still uses up one attempt.
    """
    _confirmed_context(services, context_id, body.context_version)
    _same_version(services.reviews.get(context_id, review_id), body.context_version)
    model = _model(services)
    session = services.reviews.begin_challenge(context_id, review_id)
    challenge = Challenge(
        request=session.request,
        assessment=session.review.assessment,
        previous=session.current,
        counterevidence=body.counterevidence,
        earlier=session.earlier,
    )
    try:
        with metered_run("reconsideration", model.name) as run:
            result = run_reconsideration(
                challenge,
                model,
                call_timeout_seconds=services.review_limits.call_timeout_seconds,
                deadline_seconds=services.review_limits.deadline_seconds,
            )
            run.details["verdict"] = result.recommendation.verdict
            run.details["verdict_changed"] = str(result.verdict_changed).lower()
        result = replace(result, model=answered_by(run, result.model))
    except BaseException:
        services.reviews.finish_challenge(context_id, review_id, None)
        raise
    finished = services.reviews.finish_challenge(context_id, review_id, result)
    return ReviewSessionOut.from_session(finished)


@router.post(
    "/{context_id}/initiative-reviews/{review_id}/decision",
    response_model=ReviewSessionOut,
    responses=_SESSION_ERRORS,
)
def record_decision(
    context_id: UUID, review_id: UUID, body: DecisionRequest, services: ServicesDep
) -> ReviewSessionOut:
    """Record the founder's own decision. No model call, and nothing else changes."""
    _confirmed_context(services, context_id, body.context_version)
    _same_version(services.reviews.get(context_id, review_id), body.context_version)
    now: Callable[[], datetime] = services.clock

    def decide(session: ReviewSession) -> FounderDecision:
        ai = session.current
        plan = check_decision(
            session.review.assessment,
            verdict=body.verdict,
            paused_ids=body.paused_commitment_ids,
            reason=body.reason,
            acknowledge_over_capacity=body.acknowledge_over_capacity,
            ai_verdict=ai.verdict,
            ai_paused_ids=ai.paused_commitment_ids,
        )
        return FounderDecision(
            verdict=body.verdict,
            follows_ai=follows_ai(
                body.verdict,
                body.paused_commitment_ids,
                ai_verdict=ai.verdict,
                ai_paused_ids=ai.paused_commitment_ids,
            ),
            ai_verdict=ai.verdict,
            reason=body.reason,
            plan=plan,
            acknowledged_over_capacity=body.acknowledge_over_capacity and not plan.feasible,
            recorded_at=now(),
        )

    return ReviewSessionOut.from_session(
        services.reviews.record_decision(context_id, review_id, decide)
    )
