"""The Monday Sort: the founder's week in This week / Later / Drop (ADR-026).

- ``assessment``: totals for the founder's own piles. Deterministic, no AI, no cost: the
  page calls it on every change, so the figures shown always come from the engine.
- ``estimate-guesses``: AI time guesses for tasks with no estimate, as labelled ranges.
- ``sort``: an AI proposal of piles with a reason per task, made by the four-role team
  (ADR-029) and checked by Python.

Nothing is stored. A sort or a guess is a proposal; only the founder's own edits, sent
back to ``assessment``, ever count.
"""

from dataclasses import replace
from uuid import UUID

from fastapi import APIRouter

from anti_roadmap_api.api.dependencies import Services, ServicesDep
from anti_roadmap_api.core.ai_metrics import answered_by, metered_run
from anti_roadmap_api.domain import week_plan as domain
from anti_roadmap_api.domain.errors import ContextNotFoundError
from anti_roadmap_api.domain.strategic_context import StrategicContext
from anti_roadmap_api.orchestration.llm import ModelNotConfiguredError, StructuredModel
from anti_roadmap_api.orchestration.week_plan.sort import StepLimits, guess_estimates, sort_week
from anti_roadmap_api.schemas.errors import ErrorResponse
from anti_roadmap_api.schemas.week_plan import (
    EstimateGuessesOut,
    WeekPlanAssessmentOut,
    WeekPlanRequest,
    WeekSortOut,
)

router = APIRouter(prefix="/strategic-contexts", tags=["week plans"])

_CONTEXT_ERRORS: dict[int | str, dict[str, object]] = {
    404: {"model": ErrorResponse, "description": "No context with this id."},
    409: {
        "model": ErrorResponse,
        "description": "The context is not confirmed, or its version differs.",
    },
    422: {"model": ErrorResponse, "description": "Input failed validation."},
}
_AI_ERRORS: dict[int | str, dict[str, object]] = {
    **_CONTEXT_ERRORS,
    502: {
        "model": ErrorResponse,
        "description": "The model failed, or its answer failed validation.",
    },
    503: {"model": ErrorResponse, "description": "No model API key is configured."},
    504: {"model": ErrorResponse, "description": "The model ran out of time."},
}


def _context(services: Services, context_id: UUID) -> StrategicContext:
    context = services.strategic_contexts.get(context_id)
    if context is None:
        raise ContextNotFoundError(context_id)
    return context


def _step_limits(services: Services) -> StepLimits:
    limits = services.review_limits
    return StepLimits(
        call_timeout_seconds=limits.call_timeout_seconds,
        deadline_seconds=limits.plan_deadline_seconds,
        model_attempts=limits.model_attempts,
    )


def _sort_limits(services: Services) -> StepLimits:
    # Four roles and a possible revision: the sort gets the review's deadline.
    limits = services.review_limits
    return StepLimits(
        call_timeout_seconds=limits.call_timeout_seconds,
        deadline_seconds=limits.deadline_seconds,
        model_attempts=limits.model_attempts,
    )


def _ready_model(services: Services, context: StrategicContext, version: int) -> StructuredModel:
    # Context problems are reported before anything costs a model call.
    domain.check_context(context, version)
    if services.reasoning_model is None:
        raise ModelNotConfiguredError("No AI provider key is set.")
    return services.reasoning_model


@router.post(
    "/{context_id}/week-plans/assessment",
    response_model=WeekPlanAssessmentOut,
    responses=_CONTEXT_ERRORS,
)
def assess_week_plan(
    context_id: UUID, body: WeekPlanRequest, services: ServicesDep
) -> WeekPlanAssessmentOut:
    """Totals for the founder's tasks and piles. No AI; stores nothing."""
    assessment = domain.assess_week_plan(
        _context(services, context_id),
        expected_context_version=body.context_version,
        items=body.domain_items(),
    )
    return WeekPlanAssessmentOut.from_domain(assessment)


@router.post(
    "/{context_id}/week-plans/estimate-guesses",
    response_model=EstimateGuessesOut,
    responses=_AI_ERRORS,
)
def guess_week_estimates(
    context_id: UUID, body: WeekPlanRequest, services: ServicesDep
) -> EstimateGuessesOut:
    """AI time guesses for the tasks with no estimate. Counted only once confirmed."""
    context = _context(services, context_id)
    model = _ready_model(services, context, body.context_version)
    items = body.domain_items()
    with metered_run("estimate_guess", model.name) as run:
        result = guess_estimates(
            context,
            expected_context_version=body.context_version,
            items=items,
            model=model,
            limits=_step_limits(services),
        )
        run.details["guesses"] = str(len(result.guesses))
    result = replace(result, model=answered_by(run, result.model))
    return EstimateGuessesOut.from_result(context.id, context.version, result)


@router.post("/{context_id}/week-plans/sort", response_model=WeekSortOut, responses=_AI_ERRORS)
def sort_week_plan(context_id: UUID, body: WeekPlanRequest, services: ServicesDep) -> WeekSortOut:
    """An AI proposal of This week / Later / Drop. The founder's piles are not changed."""
    context = _context(services, context_id)
    model = _ready_model(services, context, body.context_version)
    items = body.domain_items()
    # Missing estimates, and must-do tasks that cannot all fit, are a 422 before any
    # model call.
    domain.assess_week_plan(
        context,
        expected_context_version=body.context_version,
        items=items,
        require_estimates=True,
    )
    domain.check_must_fit(context, items)
    with metered_run("week_sort", model.name) as run:
        result = sort_week(
            context,
            expected_context_version=body.context_version,
            items=items,
            model=model,
            limits=_sort_limits(services),
        )
        f = result.assessment.figures
        run.details["tasks"] = str(len(items))
        run.details["fits"] = str(f.fits)
    result = replace(result, model=answered_by(run, result.model))
    return WeekSortOut.from_result(result)
