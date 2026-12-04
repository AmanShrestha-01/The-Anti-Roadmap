"""What the model must return for the Monday Sort. Strict, like the review contracts:
every field required, no extra keys, limits enforced by Python validators."""

from typing import Annotated, Literal

from pydantic import AfterValidator

from anti_roadmap_api.orchestration.review.contracts import Contract, Short, _at_most

PileName = Literal["this_week", "later", "drop"]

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


class Placement(Contract):
    id: str
    pile: PileName
    reason: Short


class WeekSortDraft(Contract):
    placements: Annotated[list[Placement], AfterValidator(_at_most(MAX_ITEMS))]
    # One or two sentences on the shape of the week, for the founder.
    summary: Short
