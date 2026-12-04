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
- **Browser tests are a small essential set.** Since M2.3, Playwright covers intake,
  confirmation, a version conflict, the capacity check, invalid input, an unavailable API
  and overflow at 375 and 1440 px, in Chromium only. Other browsers, timeout recovery,
  screen readers and the pages without JavaScript are still untested (see
  `docs/TESTING.md`).
- **Python 3.13 untested.** README lists 3.12 and 3.13 as supported; local and CI runs
  use 3.12 only.
- **`@types/node` ^20 on a Node 26 runtime.** Accepted in ADR-012; revisit when server
  code uses Node APIs.

Added by M2.1, accepted for local demo use only:

- **No authentication.** A draft's random id (UUID) is the only key to it. Anyone who has
  the link, or can reach the API, can read, edit or confirm it. Use synthetic data.
- **In-memory storage.** Contexts are lost when the API restarts, are not shared between
  Uvicorn workers, and the oldest are evicted beyond 1,000. PostgreSQL arrives in
  Milestone 4.
- **No API request-size limit or rate limiting.** Field limits bound what is accepted, not
  the raw body size; Next.js caps Server Action bodies at 1 MB. Planned for Milestone 5.

Added by M2.2, accepted as low priority (cosmetic; none gives a wrong figure or blocks a
workflow):

- **Malformed-JSON error field.** For a request body that is not valid JSON, the error's
  `field` can be a character position (for example `"12"`) rather than a field name. The
  message ("The request body is not valid JSON.") is correct, and the web app always sends
  valid JSON.
- **Redundant "0 h to displace" row.** When a proposal fits, the capacity result can still
  show "Existing work to displace for it to fit: 0 h". The figure is correct, just
  unnecessary.
- **Interactive browser checks only partly automated.** Since M2.3, Playwright covers the
  capacity page's LaunchPad result, its announcement, out-of-date marking and invalid
  input. The other result states (proposal larger than the week, existing overload,
  unknown estimates) and the accessible names were checked only by the M2.2 builder
  scripts (see `docs/TESTING.md`).

## Milestone 2: Deterministic core and strategic context ⏳ (approved, in progress)

### M2.1 Founder intake and confirmation ✅

| Item                                                                         | Status |
| ---------------------------------------------------------------------------- | ------ |
| `domain/strategic_context.py`: input limits, deadline rule, list de-duplication, draft → confirmed lifecycle with version checks | ✅ |
| Storage port plus in-memory implementation with compare-and-set saves (no database) | ✅ |
| `POST /strategic-contexts`, `GET`/`PUT /strategic-contexts/{id}`, `POST /strategic-contexts/{id}/confirmation`; one error envelope for 404/409/422 | ✅ |
| Web `/intake` → `/intake/[id]`: create, review, edit, explicit confirmation, via Server Actions | ✅ |
| Handling of invalid input, stale versions, missing drafts, API down and API timeout | ✅ |
| Tests: 105 pytest (API) and 21 web unit tests (`node --test`)               | ✅ |
| Real browser → Next.js → FastAPI flow verified (manual script, outside CI)   | ✅ |

CORS is no longer needed: the web server calls the API server-side (ADR-013).

### M2.2 Deterministic commitment and capacity core ✅

| Item                                                                         | Status |
| ---------------------------------------------------------------------------- | ------ |
| `domain/capacity.py`: commitments (id, description, estimate, ISO week, committed/proposed), integer-minute arithmetic, bounds for missing estimates; existing overage kept apart from the shortfall the proposal adds; minimum displacement only when displacement can make it fit, otherwise the unavoidable shortfall; plain-language explanation (ADR-020) | ✅ |
| `POST /strategic-contexts/{id}/capacity-assessments`: stateless; confirmed context and current version required; duplicate ids and week mismatches refused; `recommendation` always `null` | ✅ |
| Web `/intake/[id]/capacity`: minimal form that calls the API and displays its figures (no calculations in the browser) | ✅ |
| Tests: 115 new pytest (66 domain, 49 API) and 18 new web unit tests; LaunchPad AI gives 12 h allocated, 3 h remaining, 22 h total, 7 h shortfall | ✅ |
| Real HTTP and browser checks (builder-run temporary scripts, outside CI; see `docs/TESTING.md`) | ✅ |

Nothing is stored: commitments are re-entered per check until persistence (Milestone 4).

### M2.3 Essential browser automation ✅ (merged in PR #3)

| Item | Status |
| ---- | ------ |
| Playwright 1.65.2 (Chromium) in `apps/web`, run against real Uvicorn and `next start` through Playwright's `webServer`, with dedicated ports, no server reuse and a clean shutdown (ADR-021) | ✅ |
| 9 tests: intake, edit and confirm; invalid intake input; stale-version conflict; LaunchPad AI capacity (15 h, 12 h, 10 h, 7 h short); invalid capacity input; API unavailable (intake and pages); no overflow at 375 and 1440 px | ✅ |
| One command: `make e2e` (`npm run test:e2e`); local results 9 of 9, 90 of 90 with `--repeat-each=10`, and 3 clean back-to-back runs | ✅ |
| CI: a separate E2E job (API venv, `npx playwright install --with-deps chromium`, `npm run test:e2e`); the Web and API jobs are unchanged. Passed on GitHub Actions for PR #3 head `33f25c7` (run 47234293692: Web, API and E2E all succeeded; 9 E2E tests passed) | ✅ |

### UI/UX prototype (before Milestone 3) 🔍 (built, awaiting review)

| Item | Status |
| ---- | ------ |
| `/demo`: a bright, editorial landing page and four screens: dashboard, evaluate an initiative, decision review, decision outcome | ✅ |
| Landing: oversized masked headline, an interactive CSS 3D "week box" (15 h of glass, the commitments as slabs, a 10 h migration that does not fit), and three sticky scroll chapters (the problem, the reasoning, your call) that drive the same box | ✅ |
| Dashboard: metric cards, the week's capacity bar and commitments, recent sample decisions (plus this tab's decision) | ✅ |
| Evaluate: a validated initiative form with a live preview and a sample fill; the review screen names any fields changed from the sample, which the script does not consider | ✅ |
| Review: the sample verdict, trade-off with a capacity bar, evidence, assumptions, what would change it, what was not assessed, four reviewer cards; challenge with new information (one recognised case revises DEFER to DO, anything else is explicitly left unchanged); the founder's DO/DEFER/DROP with a required reason to override | ✅ |
| Outcome: the decision, accepted or overridden, the week after it, suggested next steps | ✅ |
| DO/DEFER/DROP each have a shape and symbol as well as a colour (circle and tick, rounded square and pause, diamond and cross) | ✅ |
| Fixed LaunchPad AI figures as constants matching the capacity check; no arithmetic for displayed figures in the browser (ADR-022) | ✅ |
| Brand mark recoloured for the bright theme (also the favicon and the landing header logo) | ✅ |
| Motion for React (`motion` 14.14.0, the only new dependency) under `MotionConfig reducedMotion="user"`; CSS keyframes stopped under `prefers-reduced-motion`; no WebGL, Three.js or smooth-scroll library | ✅ |
| Tests: 8 web unit tests and 2 Playwright tests (journey; no overflow at 375 px) | ✅ |

The existing landing, intake and capacity routes are unchanged, apart from a "Try the
prototype" link and the new logo in the landing header, and the new favicon.

### Remaining in Milestone 2

- Nothing beyond review of the UI/UX prototype. Broader browser coverage (other browsers, timeout
  recovery, screen readers) is not planned for Milestone 2.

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
