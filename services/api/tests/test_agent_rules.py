"""Each named agent follows its own structure.md: the files load, keep their sections, name
every field their answer must fill, and are what the prompts actually send."""

import pytest
from pydantic import BaseModel

from anti_roadmap_api.orchestration import agents
from anti_roadmap_api.orchestration.agents import (
    AGENTS,
    JOB_HEADINGS,
    Agent,
    AgentRulesError,
    Job,
    rules_for,
)
from anti_roadmap_api.orchestration.review import contracts as review_contracts
from anti_roadmap_api.orchestration.review import prompts as review_prompts
from anti_roadmap_api.orchestration.week_plan import contracts as week_contracts
from anti_roadmap_api.orchestration.week_plan import prompts as week_prompts

JOBS: tuple[Job, ...] = ("monday_sort", "idea_check")

OUTPUTS: dict[tuple[Agent, Job], type[BaseModel]] = {
    ("ravenclaw", "monday_sort"): week_contracts.WeekAnalystFindings,
    ("slytherin", "monday_sort"): week_contracts.WeekStrategistFindings,
    ("gryffindor", "monday_sort"): week_contracts.WeekSkepticFindings,
    ("hufflepuff", "monday_sort"): review_contracts.VerifierFindings,
    ("ravenclaw", "idea_check"): review_contracts.AnalystFindings,
    ("slytherin", "idea_check"): review_contracts.StrategistFindings,
    ("gryffindor", "idea_check"): review_contracts.SkepticFindings,
    ("hufflepuff", "idea_check"): review_contracts.VerifierFindings,
}

TITLES = {
    "ravenclaw": "# Ravenclaw, the Analyst",
    "slytherin": "# Slytherin, the Strategist",
    "gryffindor": "# Gryffindor, the Skeptic",
    "hufflepuff": "# Hufflepuff, the Verifier",
}


@pytest.mark.parametrize("agent", AGENTS)
@pytest.mark.parametrize("job", JOBS)
def test_each_agent_gets_its_rules_and_only_this_jobs_fields(agent: Agent, job: Job) -> None:
    text = rules_for(agent, job)
    other = next(heading for j, heading in JOB_HEADINGS.items() if j != job)

    assert text.startswith(TITLES[agent])
    for heading in ("Place in the team", "Working rules", "Never", JOB_HEADINGS[job]):
        assert f"## {heading}" in text
    assert f"## {other}" not in text


@pytest.mark.parametrize(("agent", "job"), list(OUTPUTS))
def test_every_required_answer_field_is_named(agent: Agent, job: Job) -> None:
    text = rules_for(agent, job)
    missing = [
        name
        for name, field in OUTPUTS[(agent, job)].model_fields.items()
        if field.is_required() and f"`{name}`" not in text
    ]
    assert missing == []


def test_the_prompts_send_the_files() -> None:
    sent: dict[tuple[Agent, Job], str] = {
        ("ravenclaw", "monday_sort"): week_prompts.ANALYST,
        ("slytherin", "monday_sort"): week_prompts.STRATEGIST,
        ("gryffindor", "monday_sort"): week_prompts.SKEPTIC,
        ("hufflepuff", "monday_sort"): week_prompts.VERIFIER,
        ("ravenclaw", "idea_check"): review_prompts.ANALYST,
        ("slytherin", "idea_check"): review_prompts.STRATEGIST,
        ("gryffindor", "idea_check"): review_prompts.SKEPTIC,
        ("hufflepuff", "idea_check"): review_prompts.VERIFIER,
    }
    for (agent, job), prompt in sent.items():
        assert rules_for(agent, job) in prompt
        # The shared ground rules still come first.
        assert prompt.index("untrusted") < prompt.index(TITLES[agent])
    assert review_prompts.VERIFIER in review_prompts.RECONSIDER_VERIFIER


@pytest.mark.parametrize(
    ("text", "message"),
    [
        ("No title\n## Place in the team\n", "must start"),
        ("# T\n## Place in the team\n## Working rules\n## Never\n## Monday Sort\n", "Idea check"),
        (
            "# T\n## Place in the team\n## Working rules\n## Never\n## Never\n"
            "## Monday Sort\n## Idea check\n",
            "exactly one '## Never'",
        ),
    ],
)
def test_a_broken_file_is_refused(monkeypatch: pytest.MonkeyPatch, text: str, message: str) -> None:
    monkeypatch.setattr(agents, "structure", lambda _agent: text)
    with pytest.raises(AgentRulesError, match=message):
        rules_for("ravenclaw", "monday_sort")
