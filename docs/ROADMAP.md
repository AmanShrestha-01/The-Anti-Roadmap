# Roadmap

Legend: ✅ built and verified · 🟡 written, not yet verified · ⏳ planned · ❓ open question

Milestones after 1 are a proposal. Each needs the project owner's approval before work
starts, and scope may change.

## Milestone 1: Foundation ✅

| Item                                                        | Status |
| ----------------------------------------------------------- | ------ |
| Monorepo layout: `apps/web`, `services/api`, `docs/`        | ✅     |
| Responsive landing page introducing the product and its two workflows | ✅ |
| FastAPI `GET /health` with typed response model             | ✅     |
| Typed environment settings; docs disabled in production     | ✅     |
| pytest suite (8 tests)                                      | ✅     |
| mypy `--strict` covers source and tests                     | ✅     |
| Ruff, mypy `--strict`, ESLint, `tsc` type-check             | ✅     |
| GitHub Actions CI for web and API (passed for initial commit `ecbe51b`) | ✅ |
| `.gitignore`, `.env.example`, setup instructions, `CLAUDE.md` | ✅   |
| Product, architecture, decisions, testing, hackathon and learning docs | ✅ |

Not included, by design: LLM integration, LangGraph, database, uploads, authentication,
prioritisation logic, web ↔ API integration.

### Known open risks

Accepted for Milestone 1 and carried forward. None blocks the foundation; each should be
resolved or consciously re-accepted before it starts to matter.

- **No Python lockfile.** `pyproject.toml` pins direct dependencies only; transitive
  versions (Starlette, pydantic-core, AnyIO, ...) resolve at install time, so CI and local
  environments can drift.
- **No automated secret scanning or Python dependency audit.** gitleaks/trufflehog and
  pip-audit have never run. Coverage so far is a manual pattern-based scan and `npm audit`
  (also reported by `npm ci` in CI: 0 vulnerabilities). Planned for Milestone 5.
- **Actions pinned to mutable tags.** `actions/checkout`, `setup-node` and `setup-python`
  use `@v7`, not commit SHAs.
- **No automated web tests.** The responsive layout (375 / 768 / 1440 px) was checked
  manually in headless Chrome only. Playwright is planned for Milestone 2.
- **Python 3.13 untested.** README lists 3.12 and 3.13 as supported; local and CI runs
  use 3.12 only.
- **`@types/node` ^20 on a Node 26 runtime.** Accepted in ADR-012; revisit when server
  code uses Node APIs.

## Milestone 2: Deterministic core and strategic context ⏳ (proposed)

- `domain/` models: strategic context, commitment, capacity; pure capacity calculations
  with exhaustive unit tests.
- API endpoints to create and confirm strategic context (manual entry only).
- Web form for context entry and confirmation; CORS for the web origin.
- First Playwright test of the landing page and form.

## Milestone 3: AI-assisted reviews ⏳ (proposed)

- Model client (free-tier Gemini or an open-weight model) behind an interface in
  `infrastructure/`, with a fake implementation for tests.
- LangGraph orchestration for context clarification and the new-commitment review.
- Strict schema validation of model output; recommendation with evidence, uncertainty and
  opportunity cost; explicit founder approval endpoint.

## Milestone 4: Weekly review, documents and persistence ⏳ (proposed)

- Weekly strategic review workflow.
- PostgreSQL persistence for context, commitments and approved decisions.
- PDF / Markdown / text upload with size and type limits and text extraction.
- Authentication sufficient for a demo.

## Milestone 5: Hardening and demo ⏳ (proposed)

- Content-Security-Policy, rate limiting, secret scanning and dependency audit in CI.
- Deployment (front end and API) and end-to-end Playwright demo of the LaunchPad AI
  scenario.

## Open questions ❓

- Which free-tier or open-weight model meets quality and rate-limit needs for the demo?
- How to measure "better decisions" and "time saved" credibly within a hackathon?
- Single-founder accounts only, or co-founder workspaces?
- Hosting choice for the FastAPI service and PostgreSQL within free tiers.
