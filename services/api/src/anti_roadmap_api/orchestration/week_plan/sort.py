"""The Monday Sort's two AI steps, each a single model call checked by plain Python.

Deliberately not a LangGraph workflow (ADR-026): one proposal per step, validated by the
same deterministic rules as the initiative review, with one retry carrying the problems
back. A second failure is an error, never a substitute answer. Nothing is stored.

- ``guess_estimates``: hours for tasks the founder has not estimated, as labelled ranges.
  They are suggestions: the arithmetic only ever uses hours the founder sends back.
- ``sort_week``: a This week / Later / Drop proposal with a reason per task. Python checks
  that every task is placed once and that This week fits the founder's hours.
"""

import json
import time
from collections.abc import Callable, Sequence
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from typing import Any

from anti_roadmap_api.core.ai_metrics import note_role_retry
from anti_roadmap_api.domain import review_rules
from anti_roadmap_api.domain.capacity import Figure, hours_from_minutes
from anti_roadmap_api.domain.strategic_context import StrategicContext
from anti_roadmap_api.domain.week_plan import (
    Pile,
    PlanItem,
    WeekPlanAssessment,
    assess_week_plan,
    with_piles,
)
from anti_roadmap_api.orchestration.llm import (
    ModelOutputError,
    ModelTimeoutError,
    OutputT,
    StructuredModel,
)
from anti_roadmap_api.orchestration.week_plan import prompts
from anti_roadmap_api.orchestration.week_plan.contracts import (
    EstimateGuess,
    EstimateGuesses,
    WeekSortDraft,
)

STEP = Decimal("0.25")
MIN_GUESS = Decimal("0.25")
MAX_GUESS = Decimal("40")


class WeekPlanRejectedError(ModelOutputError):
    """The answer still broke the rules after one retry; nothing is shown."""

    def __init__(self, what: str, problems: Sequence[str]) -> None:
        super().__init__(f"The {what} failed validation after a retry.")
        self.problems = tuple(problems)


@dataclass(frozen=True, slots=True)
class GuessResult:
    model: str
    guesses: tuple[EstimateGuess, ...]


@dataclass(frozen=True, slots=True)
class SortResult:
    model: str
    draft: WeekSortDraft
    # The founder's tasks with the proposed piles, totalled by the capacity engine.
    assessment: WeekPlanAssessment
    retried: bool
    checks: tuple[str, ...]


# --- Data sent to the model ----------------------------------------------------------


def _hours(minutes: int | None) -> float | None:
    return None if minutes is None else float(hours_from_minutes(minutes))


def _context(context: StrategicContext) -> dict[str, Any]:
    d = context.details
    return {
        "company_name": d.company_name,
        "product_description": d.product_description,
        "stage": d.stage.value,
        "team_size": d.team_size,
        "primary_goal": d.primary_goal,
        "goal_deadline": d.goal_deadline.isoformat() if d.goal_deadline else None,
        "secondary_goals": list(d.secondary_goals),
        "constraints": list(d.constraints),
    }


def _tasks(items: Sequence[PlanItem]) -> list[dict[str, Any]]:
    return [
        {"id": i.id, "title": i.title, "estimated_hours": _hours(i.estimated_minutes)}
        for i in items
    ]


def _founder_texts(context: StrategicContext, items: Sequence[PlanItem]) -> list[str]:
    d = context.details
    deadline = [d.goal_deadline.isoformat()] if d.goal_deadline else []
    return [
        d.company_name,
        d.product_description,
        d.primary_goal,
        *d.secondary_goals,
        *d.constraints,
        *deadline,
        *(i.title for i in items),
    ]


def _figure_hours(figure: Figure) -> Decimal:
    return hours_from_minutes(figure.minutes).normalize()


# --- One checked call ----------------------------------------------------------------


@dataclass(frozen=True, slots=True)
class StepLimits:
    """Time limits for one step (a guess or a sort), the validation retry included."""

    call_timeout_seconds: float
    deadline_seconds: float
    # Attempts the model client makes per call (1 + its own retries).
    model_attempts: int = 1


def _budget(limits: StepLimits, clock: Callable[[], float]) -> Callable[[], float]:
    """Seconds allowed for the next model call. Each attempt the client may make gets an
    equal share of what is left, so one step never outlasts its deadline."""
    started = clock()

    def budget() -> float:
        remaining = limits.deadline_seconds - (clock() - started)
        if remaining <= 1:
            raise ModelTimeoutError("The AI took too long, so it was stopped.")
        return min(limits.call_timeout_seconds, remaining / max(limits.model_attempts, 1))

    return budget


def _checked_call(
    model: StructuredModel,
    *,
    role: str,
    what: str,
    instructions: str,
    data: dict[str, Any],
    output_type: type[OutputT],
    check: Callable[[OutputT], list[str]],
    limits: StepLimits,
    clock: Callable[[], float],
) -> tuple[OutputT, bool]:
    """Call once; on rule problems, retry once with them as feedback, if time is left.
    Returns the answer and whether it took a retry."""
    budget = _budget(limits, clock)

    def ask(payload: dict[str, Any]) -> OutputT:
        return model.generate(
            role=role,
            instructions=instructions,
            data=json.dumps(payload, ensure_ascii=False, indent=1),
            output_type=output_type,
            timeout_seconds=budget(),
        )

    answer = ask(data)
    problems = check(answer)
    if not problems:
        return answer, False
    note_role_retry()
    answer = ask({**data, "revision_feedback": problems})
    problems = check(answer)
    if problems:
        raise WeekPlanRejectedError(what, problems)
    return answer, True


def _ids_problems(given: Sequence[str], expected: Sequence[str], what: str) -> list[str]:
    wanted = {i.casefold() for i in expected}
    seen = [i.casefold() for i in given]
    problems = []
    unknown = sorted({i for i in given if i.casefold() not in wanted})
    missing = sorted({i for i in expected if i.casefold() not in seen})
    if unknown:
        problems.append(f"{what} names task ids that were not asked for: {', '.join(unknown)}.")
    if missing:
        problems.append(f"{what} leaves out task ids: {', '.join(missing)}.")
    if len(set(seen)) != len(seen):
        problems.append(f"{what} lists a task more than once.")
    return problems


# --- Time guesses --------------------------------------------------------------------


def _decimal(value: float) -> Decimal | None:
    try:
        return Decimal(str(value)).normalize()
    except InvalidOperation:  # pragma: no cover - floats always convert
        return None


def _guess_problems(guess: EstimateGuess, quoted: frozenset[Decimal]) -> list[str]:
    values = [_decimal(v) for v in (guess.low_hours, guess.likely_hours, guess.high_hours)]
    if any(v is None for v in values):  # pragma: no cover - see _decimal
        return [f"{guess.id}: hours must be numbers."]
    low, likely, high = (v for v in values if v is not None)
    problems = []
    if any(v % STEP for v in (low, likely, high)):
        problems.append(f"{guess.id}: use quarter hours (multiples of 0.25).")
    if not (MIN_GUESS <= low <= likely <= high <= MAX_GUESS):
        problems.append(
            f"{guess.id}: need {MIN_GUESS} <= low_hours <= likely_hours <= high_hours <= "
            f"{MAX_GUESS}."
        )
    problems += [
        f"{guess.id}: {p}"
        for p in review_rules.check_text([guess.basis], frozenset({low, likely, high}) | quoted)
    ]
    return problems


def guess_estimates(
    context: StrategicContext,
    *,
    expected_context_version: int,
    items: Sequence[PlanItem],
    model: StructuredModel,
    limits: StepLimits,
    clock: Callable[[], float] = time.monotonic,
) -> GuessResult:
    """Suggest hours for every task without a founder estimate. Changes nothing."""
    assessment = assess_week_plan(
        context, expected_context_version=expected_context_version, items=items
    )
    missing = list(assessment.unestimated)
    if not missing:
        return GuessResult(model=model.name, guesses=())
    founder = _founder_texts(context, items)
    quoted = review_rules.hour_figures_in(founder)

    def check(out: EstimateGuesses) -> list[str]:
        problems = _ids_problems([g.id for g in out.guesses], missing, "guesses")
        for guess in out.guesses:
            problems += _guess_problems(guess, quoted)
        problems += review_rules.check_dates([g.basis for g in out.guesses], founder)
        return problems

    data = {
        "context": _context(context),
        "capacity_hours": context.details.weekly_capacity_hours,
        "tasks": _tasks(items),
        "guess_for": missing,
    }
    answer, _ = _checked_call(
        model,
        role="estimator",
        what="time guesses",
        instructions=prompts.ESTIMATOR,
        data=data,
        output_type=EstimateGuesses,
        check=check,
        limits=limits,
        clock=clock,
    )
    order = {i.casefold(): n for n, i in enumerate(missing)}
    guesses = tuple(sorted(answer.guesses, key=lambda g: order[g.id.casefold()]))
    return GuessResult(model=model.name, guesses=guesses)


# --- The sort ------------------------------------------------------------------------


def _texts(draft: WeekSortDraft) -> list[str]:
    return [draft.summary, *(p.reason for p in draft.placements)]


def sort_week(
    context: StrategicContext,
    *,
    expected_context_version: int,
    items: Sequence[PlanItem],
    model: StructuredModel,
    limits: StepLimits,
    clock: Callable[[], float] = time.monotonic,
) -> SortResult:
    """Propose This week / Later / Drop for every task. Every task needs a founder-confirmed
    estimate first; the founder's own piles, if any, are ignored by the proposal and kept
    by the caller."""
    before = assess_week_plan(
        context,
        expected_context_version=expected_context_version,
        items=items,
        require_estimates=True,
    )
    ids = [i.id for i in items]
    founder = _founder_texts(context, items)
    quoted = review_rules.hour_figures_in(founder)
    proposed: dict[str, WeekPlanAssessment] = {}

    def check(out: WeekSortDraft) -> list[str]:
        problems = _ids_problems([p.id for p in out.placements], ids, "placements")
        if problems:
            return problems
        piles = {p.id.casefold(): Pile(p.pile) for p in out.placements}
        result = assess_week_plan(
            context,
            expected_context_version=expected_context_version,
            items=with_piles(items, piles),
        )
        f = result.figures
        if f.this_week_over.minutes > 0:
            problems.append(
                f"This week plans {_figure_hours(f.this_week)} h, more than the "
                f"{_figure_hours(f.capacity)} h available. Move tasks to later or drop until "
                "it fits."
            )
        allowed = (
            frozenset(
                {
                    *(_figure_hours(x) for x in (f.capacity, f.all_work, f.all_over, f.this_week)),
                    *(_figure_hours(x) for x in (f.this_week_free, f.later, f.drop)),
                    *(
                        hours_from_minutes(i.estimated_minutes).normalize()
                        for i in items
                        if i.estimated_minutes is not None
                    ),
                }
            )
            | quoted
        )
        problems += review_rules.check_text(_texts(out), allowed)
        problems += review_rules.check_dates(_texts(out), founder)
        proposed["latest"] = result
        return problems

    f = before.figures
    data = {
        "context": _context(context),
        "capacity_hours": context.details.weekly_capacity_hours,
        "tasks": _tasks(items),
        "totals_from_code": {
            "all_tasks_hours": float(hours_from_minutes(f.all_work.minutes)),
            "hours_over_capacity_if_all_kept": float(hours_from_minutes(f.all_over.minutes)),
        },
    }
    draft, retried = _checked_call(
        model,
        role="sorter",
        what="week sort",
        instructions=prompts.SORTER,
        data=data,
        output_type=WeekSortDraft,
        check=check,
        limits=limits,
        clock=clock,
    )
    order = {i.casefold(): n for n, i in enumerate(ids)}
    draft = draft.model_copy(
        update={"placements": sorted(draft.placements, key=lambda p: order[p.id.casefold()])}
    )
    return SortResult(
        model=model.name,
        draft=draft,
        assessment=proposed["latest"],
        retried=retried,
        checks=(
            "Every task is placed exactly once.",
            "This week fits in your hours, checked by code, not by the AI.",
            "Every hour figure comes from your own estimates or the code's totals.",
            "No invented dates, percentages or links.",
        ),
    )
