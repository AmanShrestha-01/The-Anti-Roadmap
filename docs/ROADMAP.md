# Roadmap

Legend: ✅ built and verified locally · 🟡 written, not yet verified · ⏳ planned · ❓ open question

Milestones after 1 are a proposal. Each needs the project owner's approval before work
starts, and scope may change.

## Milestone 1: Foundation ✅ (CI first run pending)

| Item                                                        | Status |
| ----------------------------------------------------------- | ------ |
| Monorepo layout: `apps/web`, `services/api`, `docs/`        | ✅     |
| Responsive landing page introducing the product and its two workflows | ✅ |
| FastAPI `GET /health` with typed response model             | ✅     |
| Typed environment settings; docs disabled in production     | ✅     |
| pytest suite (8 tests)                                      | ✅     |
| mypy `--strict` covers source and tests                     | ✅     |
| Ruff, mypy `--strict`, ESLint, `tsc` type-check             | ✅     |
| GitHub Actions CI workflow for web and API (not yet run: nothing pushed) | 🟡 |
| `.gitignore`, `.env.example`, setup instructions, `CLAUDE.md` | ✅   |
| Product, architecture, decisions, testing, hackathon and learning docs | ✅ |

Not included, by design: LLM integration, LangGraph, database, uploads, authentication,
prioritisation logic, web ↔ API integration.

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
