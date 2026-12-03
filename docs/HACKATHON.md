# Hackathon context

**Event:** HETIC AI Agents for Founders Challenge 2026.

## Pitch (one paragraph)

Founders don't fail for lack of ideas; they stall because too many plausible commitments
compete for too few hours. The Anti-Roadmap is a skeptical AI cofounder that reviews each
commitment against the founder's confirmed goal and real weekly capacity and recommends
DO, DEFER or DROP, with evidence, stated uncertainty and an explicit opportunity cost.
The founder approves every decision.

## Why it is an "agent" product, responsibly

- **Multi-step reasoning** (planned): clarify context → review → argue the case against →
  propose a verdict.
- **Bounded autonomy:** it proposes, never decides. Approval is mandatory.
- **Grounded numbers:** arithmetic is done by deterministic code, not the model.
- **Safe inputs:** uploaded documents and model output are treated as untrusted.

## Demo scenario: LaunchPad AI (fictional)

| Fact                   | Value                                            |
| ---------------------- | ------------------------------------------------ |
| Company                | LaunchPad AI (fictional, synthetic)              |
| Current goal           | 20 beta users                                    |
| Weekly founder capacity| 15 hours                                         |
| Proposal               | Infrastructure migration, estimated 10 hours     |
| Deterministic facts    | 10 / 15 h ≈ 67% of the week; 5 h left for everything else |

Planned demo flow (end of the roadmap, not available today):

1. Founder enters LaunchPad AI's context; the AI asks clarifying questions (e.g. "Is the
   current stack blocking beta sign-ups?"); founder confirms.
2. Founder submits the migration via the new-commitment review.
3. The tool shows the capacity facts, the strongest case against, the uncertainty (e.g.
   unknown whether the migration affects onboarding), and a proposed verdict.
4. Founder approves or overrides; the decision is recorded with its trade-off.

## What can be shown today (Milestone 1)

- The landing page, explaining the product, both workflows, and the output format, with
  honest built/planned labels.
- The API health endpoint and a passing GitHub Actions CI run (initial commit `ecbe51b`).
- Founder intake (M2.1): enter LaunchPad AI's context, see the API's structured draft, edit
  it, and confirm it explicitly. Manual entry; no AI yet.
- The documentation set and engineering standards.

## Judging-relevant evidence

- [PRODUCT.md](PRODUCT.md): problem, audience and success criteria.
- [ARCHITECTURE.md](ARCHITECTURE.md): design and security posture.
- [DECISIONS.md](DECISIONS.md): trade-offs, recorded as we go.
- [ROADMAP.md](ROADMAP.md): built vs planned at a glance.
