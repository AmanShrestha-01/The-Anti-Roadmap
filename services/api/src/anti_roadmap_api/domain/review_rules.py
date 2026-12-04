"""Deterministic checks on an AI recommendation against the capacity engine's facts.

The model's own verifier is a second opinion, not proof. These rules are plain Python
and run on every review: a recommendation that breaks one is sent back for revision once
and otherwise rejected, never shown. They take plain values, so the domain does not
depend on any model schema.
"""

import re
from collections.abc import Iterable, Sequence
from decimal import Decimal, InvalidOperation
from typing import Literal

from anti_roadmap_api.domain.capacity import (
    Balance,
    CapacityAssessment,
    Completeness,
    hours_from_minutes,
)

Verdict = Literal["DO", "DEFER", "DROP"]
UncertaintyLevel = Literal["low", "medium", "high"]

# "7 h", "7.5 hours", "22-hour", "10hrs". Only figures tied to hours are checked: other
# numbers (20 beta users, 30 days) come from the founder's own context.
_HOUR_FIGURE = re.compile(r"(?<![\w.])(\d+(?:\.\d+)?)\s*-?\s*(?:h|hrs?|hours?)\b", re.IGNORECASE)
# A percentage reads as measured confidence or traction; nothing here measures either.
_PERCENT = re.compile(r"\d\s*%|\bper\s?cent\b", re.IGNORECASE)
_LINK = re.compile(r"https?://|\bwww\.", re.IGNORECASE)
# Dates and named days, which would read as deadlines. "May" and "March" are left out:
# they are ordinary words far more often than months in this kind of text.
_DATE = re.compile(
    r"\b(?:january|february|april|june|july|august|september|october|november|december"
    r"|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b"
    r"|\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}/\d{1,2}(?:/\d{2,4})?\b",
    re.IGNORECASE,
)


def _hours(minutes: int) -> Decimal:
    return hours_from_minutes(minutes).normalize()


def hour_figures_in(texts: Iterable[str]) -> frozenset[Decimal]:
    """Hour figures the founder wrote themselves, which a role may quote back."""
    return frozenset(
        Decimal(m.group(1)).normalize() for text in texts for m in _HOUR_FIGURE.finditer(text)
    )


def allowed_hour_figures(
    assessment: CapacityAssessment,
    paused_ids: Iterable[str] = (),
    *,
    quoted: frozenset[Decimal] = frozenset(),
) -> frozenset[Decimal]:
    """Every hour figure the engine produced, plus the effect of the proposed pauses, plus
    figures quoted from the founder's own text.

    The pause figures are computed here, in Python, so a recommendation may say "pausing
    them frees 7 h and plans 15 h" without the model doing that arithmetic.
    """
    f = assessment.figures
    figures = [
        f.capacity,
        f.existing_allocated,
        f.remaining,
        f.existing_overage,
        f.proposal,
        f.proposed_total,
        f.balance_amount,
        f.added_shortfall,
        f.minimum_displacement,
        f.unavoidable_shortfall,
    ]
    values = {_hours(fig.minutes) for fig in figures if fig is not None}
    values.update(
        _hours(c.estimated_minutes)
        for c in (*assessment.existing, assessment.proposal)
        if c.estimated_minutes is not None
    )
    values.update(quoted)
    paused = paused_minutes(assessment, paused_ids)
    if paused:
        known = f.existing_allocated.minutes
        values.update({_hours(paused), _hours(known - paused)})
        if f.proposed_total is not None:
            values.add(_hours(f.proposed_total.minutes - paused))
    return frozenset(values)


def paused_minutes(assessment: CapacityAssessment, paused_ids: Iterable[str]) -> int:
    """Known minutes of the named existing commitments (unestimated ones count as 0)."""
    wanted = {i.casefold() for i in paused_ids}
    return sum(c.estimated_minutes or 0 for c in assessment.existing if c.id.casefold() in wanted)


def check_text(texts: Iterable[str], allowed: frozenset[Decimal]) -> list[str]:
    """Hour figures must come from the engine; no percentages or links."""
    problems: list[str] = []
    unknown: list[str] = []
    for text in texts:
        for match in _HOUR_FIGURE.finditer(text):
            try:
                value = Decimal(match.group(1)).normalize()
            except InvalidOperation:  # pragma: no cover - the pattern only matches numbers
                continue
            if value not in allowed:
                unknown.append(f"{match.group(1)} h")
        if _PERCENT.search(text):
            problems.append("Uses a percentage; no figure here is a measured rate or a confidence.")
        if _LINK.search(text):
            problems.append("Cites a link; the review has no sources beyond the founder's input.")
    if unknown:
        listed = ", ".join(sorted(set(unknown)))
        problems.append(
            f"States hour figures the capacity engine did not produce: {listed}. Use only the "
            "figures provided."
        )
    return list(dict.fromkeys(problems))


def check_ids(ids: Sequence[str], existing_ids: Iterable[str], *, what: str) -> list[str]:
    known = {i.casefold() for i in existing_ids}
    unknown = sorted({i for i in ids if i.casefold() not in known})
    problems = []
    if unknown:
        problems.append(f"{what} names commitments that do not exist: {', '.join(unknown)}.")
    if len({i.casefold() for i in ids}) != len(ids):
        problems.append(f"{what} lists a commitment more than once.")
    return problems


def check_recommendation(
    assessment: CapacityAssessment,
    *,
    verdict: Verdict,
    paused_ids: Sequence[str],
    uncertainty: UncertaintyLevel,
) -> list[str]:
    """The verdict must be possible given the capacity facts."""
    f = assessment.figures
    problems = check_ids(
        paused_ids, (c.id for c in assessment.existing), what="paused_commitment_ids"
    )
    if verdict != "DO" and paused_ids:
        problems.append("Only a DO recommendation may propose pausing existing work.")

    if verdict == "DO":
        if f.proposal_exceeds_capacity:
            problems.append(
                "DO is not possible: the proposal alone needs more than the whole week's "
                "capacity, so no amount of paused work makes it fit."
            )
        elif f.balance is Balance.SHORTFALL and f.minimum_displacement is not None:
            needed = f.minimum_displacement.minutes
            if paused_minutes(assessment, paused_ids) < needed:
                problems.append(
                    f"DO leaves the week over capacity: pause at least {_hours(needed)} h of "
                    "estimated existing work (paused_commitment_ids), or choose another verdict."
                )

    if f.completeness is not Completeness.COMPLETE and uncertainty == "low":
        problems.append(
            "Uncertainty cannot be low: some estimates are missing, so the capacity figures "
            "are bounds or unknown."
        )
    return problems


def check_dates(texts: Iterable[str], founder_texts: Iterable[str]) -> list[str]:
    """Dates or named days the founder never wrote read as invented deadlines."""
    known = {m.group(0).casefold() for t in founder_texts for m in _DATE.finditer(t)}
    invented = sorted(
        {m.group(0) for t in texts for m in _DATE.finditer(t) if m.group(0).casefold() not in known}
    )
    if not invented:
        return []
    return [
        f"Mentions dates or days the founder did not give: {', '.join(invented)}. Do not "
        "invent deadlines."
    ]


ClaimStatus = Literal["consistent_with_data", "contradicted_by_data", "unverified_claim"]
ClaimRelevance = Literal["material", "minor", "irrelevant"]


def check_reconsideration(
    *,
    before: Verdict,
    after: Verdict,
    claims: Sequence[tuple[ClaimStatus, ClaimRelevance]],
    reasoning_changed: Sequence[str],
    uncertainty: UncertaintyLevel,
) -> list[str]:
    """A founder challenge may change a verdict only for a material reason (Milestone 3.2).

    Disagreement alone is not evidence: a change needs at least one material point the
    data does not contradict, the reasoning that moved must be named, and a change that
    rests only on the founder's unverified word cannot claim low uncertainty.
    """
    if before == after:
        return []
    support = [status for status, relevance in claims if relevance == "material"]
    support = [status for status in support if status != "contradicted_by_data"]
    problems: list[str] = []
    if not support:
        problems.append(
            f"The verdict changed from {before} to {after}, but no material point in the "
            f"challenge stands uncontradicted by the data. Keep {before}, or name the "
            "material point that changes it."
        )
    if not reasoning_changed:
        problems.append("The verdict changed, but reasoning_changed names nothing that moved.")
    if support and all(s == "unverified_claim" for s in support) and uncertainty == "low":
        problems.append(
            "The change rests only on unverified founder claims, so uncertainty cannot be low."
        )
    return problems
