"""What the model must return for the Monday Sort. Strict, like the review contracts:
every field required, no extra keys, limits enforced by Python validators.

The sort is a four-role team (ADR-029). Each role has its own shape: Ravenclaw (analyst)
reads the load, Slytherin (strategist) links each task to the goal, Gryffindor (skeptic)
argues for doing less, the team answer places every task, and Hufflepuff (verifier)
audits it with the review's ``VerifierFindings``.
"""

from typing import Annotated, Literal

from pydantic import AfterValidator

from anti_roadmap_api.orchestration.review.contracts import (
    Contract,
    Short,
    Text,
    _at_most,
)

PileName = Literal["this_week", "later", "drop"]
Impact = Literal["direct", "indirect", "none"]

MAX_ITEMS = 20


class EstimateGuess(Contract):
    id: str
    # A range and the likeliest point in it, in hours. Checked in Python: quarter hours,
    # low <= likely <= high.
    low_hours: float
    likely_hours: float
    high_hours: float
    # What the guess assumes the task involves, without inventing facts about the company.
    basis: Short


class EstimateGuesses(Contract):
    guesses: Annotated[list[EstimateGuess], AfterValidator(_at_most(MAX_ITEMS))]


# --- The sort team -------------------------------------------------------------------


class TaskLoad(Contract):
    id: str
    note: Short


class WeekAnalystFindings(Contract):
    """Ravenclaw: how heavy the week is and which tasks weigh the most."""

    headline: Short
    load_reading: Text
    # Notes on the tasks that shape the load; light tasks may be left out.
    tasks: Annotated[list[TaskLoad], AfterValidator(_at_most(MAX_ITEMS))]


class GoalLink(Contract):
    id: str
    impact: Impact
    why: Short


class WeekStrategistFindings(Contract):
    """Slytherin: what the week is for, and how each task moves the goal."""

    headline: Short
    focus: Short
    # Exactly one link per task.
    links: Annotated[list[GoalLink], AfterValidator(_at_most(MAX_ITEMS))]


class CutCase(Contract):
    id: str
    case: Short


class WeekSkepticFindings(Contract):
    """Gryffindor: the case for doing less."""

    headline: Short
    hard_question: Short
    # The tasks with the strongest case to wait or go; may be empty.
    cuts: Annotated[list[CutCase], AfterValidator(_at_most(MAX_ITEMS))]


class Placement(Contract):
    id: str
    pile: PileName
    reason: Short


class WeekSortDraft(Contract):
    placements: Annotated[list[Placement], AfterValidator(_at_most(MAX_ITEMS))]
    # One or two sentences on the shape of the week, for the founder.
    summary: Short
    # Permission to let go: what deferring or dropping protects. No guilt.
    letting_go: Short
