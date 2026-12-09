# Architecture

> **Built vs planned.** Sections are marked **[Built]** (exists in this repository and is
> tested) or **[Planned]** (design intent, not implemented). Built so far: the Milestone 1
> foundation and M2.1 founder intake.

## Overview

A **modular monolith**: one Next.js front end and one FastAPI back end. Inside the back
end, responsibilities are separated into layers rather than into separate services. A
hackathon-scale team gets clear boundaries without the operational cost of distributed
agents (see [DECISIONS.md](DECISIONS.md), ADR-001).

```
browser
   │  pages and form posts (Server Actions)
   ▼
apps/web (Next.js), presentation only                     [Built: landing, founder intake]
   │  HTTP/JSON from the Next.js server only, no CORS      [Built]
   ▼
services/api (FastAPI)
   api/             HTTP routers, error envelope           [Built]
   schemas/         Pydantic request/response contracts    [Built]
   core/            configuration                          [Built]
   domain/          rules and maths                        [Built: strategic context]
   orchestration/   LangGraph workflows                    [Built: M3.1 initiative review]
   infrastructure/  storage, model client, files           [Built: in-memory store, Groq and OpenAI clients]
```

## Current state [Built]

### apps/web

- Next.js 16.5 App Router, React 19, TypeScript strict, Tailwind CSS v4, ESLint.
- One route, `/`, statically prerendered at build time. Every section is a React Server
  Component, so the page ships no component JavaScript of its own.
- `src/content/landing.ts` holds all copy as typed data; `src/components/landing/*`
  render it. Copy and layout can change independently.
- Design tokens (colours, fonts) live in `src/app/globals.css` under Tailwind's `@theme`.
  Verdict colours (DO green, DEFER amber, DROP red) are reserved for verdicts only.
- Baseline security headers set in `next.config.ts`: `X-Content-Type-Options`,
  `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`; `X-Powered-By` removed.
- **Founder intake (M2.1):** `/intake` (static form) and `/intake/[contextId]` (rendered
  per request). Forms submit to Server Actions in `src/app/intake/actions.ts`, which
  re-validate ids and versions and call the API through `src/lib/strategic-context/api-client.ts`
  (marked `server-only`). The browser never calls the API, so no CORS policy is needed
  and the API address (`API_BASE_URL`) stays private (ADR-013).
- The API client sets a 5-second timeout, never retries, checks the shape of every
  response at runtime, and turns failures into typed results (`validation`,
  `not_found`, `conflict`, `unavailable`, `unexpected`) that the UI shows as messages,
  keeping what the founder typed. Messages say only what is known (ADR-018): a refused
  connection means nothing was written; after a timeout, dropped connection, 5xx or
  unreadable answer to a create, save or confirm the outcome is unknown, so the UI says so
  and offers "Check the saved draft", a read-only Server Action that reports the current
  version without re-rendering the form. Load failures are worded as load failures.
- Logs record method, path (draft ids shortened to their first 8 characters) and failure
  type, never form input. In development, `next.config.ts` excludes draft URLs from
  Next.js's request log. It also turns off Server Function logging, as a precaution:
  the Next.js docs say that log can show a call's arguments, and we have not checked
  what it prints for these actions.
- After a submission comes back with field errors, focus moves to the first invalid field;
  typed values and the `role="alert"` message are kept.
- The web app holds no business rules: it maps form text to the request body (lines →
  list, digits → number) and shows the API's field errors next to the fields.
- **Capacity check (M2.2):** `/intake/[contextId]/capacity`, linked from the confirmed
  context. A Server Action (`capacity/actions.ts`) maps the form with
  `src/lib/capacity/form.ts` (blank rows skipped, blank hours → `null`, API field paths
  mapped back to inputs) and calls `assessCapacity` in the API client. The page only
  displays the API's figures and text; the browser adds up nothing. It refuses drafts and
  says what to do instead.

### services/api

- FastAPI 0.165, Pydantic 2.14, pydantic-settings, served by Uvicorn.
- `main.py` exposes `create_app(settings)`, an application factory, so tests can build
  the app with explicit settings instead of relying on process environment.
- `core/config.py`: typed `Settings` read from `API_*` environment variables. `API_ENV`
  is validated as `development | test | production`; an unknown value fails at startup.
- `api/health.py`: `GET /health` returns `{"status","service","version"}` with a Pydantic
  response model. It checks no dependencies (none exist yet).
- OpenAPI docs (`/docs`, `/openapi.json`) are disabled when `API_ENV=production`.
- **Strategic context (M2.1):**
  - `domain/strategic_context.py`: input limits (the schemas import them), the deadline
    rule (not in the past in any time zone, at most five years ahead of the latest local
    date; ADR-017), case-insensitive de-duplication of
    list items, and the lifecycle `new_draft` → `revise_draft`* → `confirm`. Every change
    names the version it applies to; confirmed context is final. Pure functions with an
    injected clock.
  - `domain/repository.py`: the storage port. `infrastructure/memory_repository.py`
    implements it in process memory with a lock, compare-and-set `replace`, and a
    1,000-entry cap (ADR-014).
  - `api/strategic_context.py`: thin routes; `api/errors.py`: one error envelope
    `{"error": {"code", "message", "fields": [{"field", "message"}]}}` for 404, 409, 422
    and other HTTP errors, which never echoes submitted values. Unknown keys are named
    only when they look like a field name, and at most 20 problems are listed (ADR-016).
  - Confirmation requires `{"version": n, "confirmed": true}`, where `true` is the JSON
    boolean (`1`, `1.0` and `"true"` are refused), and fails with 409 if the draft
    changed since the founder loaded it (ADR-015).
  - **Capacity (M2.2, ADR-020):** `domain/capacity.py` models commitments (id,
    description, estimate in integer minutes or `None`, ISO `PlanningWeek`, `committed` or
    `proposed`) and computes `CapacityFigures` with `calculate()`: allocated, remaining
    (never negative; excess reported as overage), proposal, total, surplus / exact fit /
    shortfall split into existing overage and the part the proposal adds, the minimum
    displacement (only when displacement can make it fit; otherwise the unavoidable
    shortfall of a proposal larger than the week), and bounds when an estimate is missing.
    `assess_capacity()` checks the context is confirmed and at the requested version,
    refuses duplicate ids and week mismatches, and adds the explanation, assumptions and
    what is not assessed. `schemas/capacity.py` converts quarter hours to minutes and back;
    `api/capacity.py` is one stateless route that reads the context and stores nothing.
  - **AI initiative review (M3.1, ADR-023):** `api/review.py` (`POST
    /strategic-contexts/{id}/initiative-reviews`) checks the context exists, is confirmed
    and is at the requested version before any model call, then runs
    `orchestration/review/graph.py`. That LangGraph `StateGraph` runs `prepare_context`
    (the unchanged `assess_capacity`), then Analyst, Strategist and Skeptic, a synthesis
    node, the Verifier, and `validate`, where the rules in `domain/review_rules.py` check
    figures, ids and verdict feasibility. A failing draft is revised once, then rejected
    (502). Role outputs are the Pydantic contracts in `orchestration/review/contracts.py`
    and the instructions are in `prompts.py`. The graph depends only on the
    `StructuredModel` protocol (`orchestration/llm.py`).
    `infrastructure/groq_model.py`, `infrastructure/gemini_model.py` and
    `infrastructure/openai_model.py` implement it.
    `create_app` builds only the provider `AI_PROVIDER` selects, and only when that
    provider's key (`GROQ_API_KEY`, `GEMINI_API_KEY` or `OPENAI_API_KEY`) is set; otherwise 503
    `ai_not_configured`, with no fallback to the other provider (ADR-028). The finished review is
    kept in memory (`infrastructure/review_store.py`) under a `review_id`.
  - **Challenge and decision (M3.2, M3.3, ADR-027):** `orchestration/review/session.py`
    holds a review with its reconsiderations and decision, and the challenge limits.
    `orchestration/review/reconsider.py` is a second LangGraph graph (Challenge assessor,
    Reconsider, Verifier, `validate`) that reuses the review's data, contracts, rules and
    deadline. `domain/decision.py` checks the founder's decision and computes the decided
    week with `capacity.calculate`. Routes in `api/review.py`: `GET`
    `.../initiative-reviews/{review_id}`, `POST .../reconsiderations`, `POST .../decision`.
    In memory only; nothing the founder owns is changed.
  - **Monday Sort (ADR-026, ADR-029):** `domain/week_plan.py` totals a week's tasks per
    pile with the capacity engine's `calculate` (pure). `api/week_plan.py` exposes the
    free assessment and two AI routes. In `orchestration/week_plan/sort.py`, time guesses
    are one checked model call; the sort is a LangGraph `StateGraph` (Analyst, Strategist,
    Skeptic, team answer, Verifier, `validate`, one revision) checked with
    `domain/review_rules.py` and the engine. Nothing stored.
  - **AI run metrics (ADR-026):** `core/ai_metrics.py` collects calls per run in a
    `ContextVar`; the OpenAI adapter records provider model, tokens and timing, and each
    AI endpoint logs one summary line. `core/logging_setup.py` applies `API_LOG_LEVEL`.
    Prompts, founder text and keys are never logged.
  - `core/log_redaction.py`: a filter on Uvicorn's access logger that shortens every UUID
    in a logged path to its first 8 characters, since a draft id is its only access key.

### Tooling

- CI (`.github/workflows/ci.yml`): web lint, type-check, unit tests, build; API Ruff, mypy strict,
  pytest, and a live `/health` smoke test. Passed on GitHub for the initial commit. A
  separate E2E job (M2.3) runs the Playwright suite against real Uvicorn and `next start`.
- Browser tests (`apps/web/e2e`, `apps/web/playwright.config.ts`): Playwright starts the
  API, the web app and a second web app with no reachable API on dedicated ports, then
  stops them (ADR-021).
- Root `Makefile` wraps all commands.

## Target design [Planned]

| Layer            | Responsibility                                                                 | Must not                         |
| ---------------- | ------------------------------------------------------------------------------ | -------------------------------- |
| `apps/web`       | Forms, review screens, approval UI                                             | Hold business rules              |
| `api/`           | Routing, auth, mapping requests to use cases                                   | Contain logic or call LLMs directly |
| `schemas/`       | Request/response and LLM-output contracts                                      | Import infrastructure            |
| `domain/`        | Strategic context, commitments, capacity maths (built), verdict rules, approval state | Perform I/O or call models       |
| `orchestration/` | LangGraph workflows for context clarification and reviews                      | Do arithmetic or persist directly |
| `infrastructure/`| PostgreSQL repositories, model client (free-tier Gemini or open-weight), document text extraction | Encode business rules |

Planned request path for a commitment review:

1. Web sends the proposal (title, estimated hours) to the API.
2. API validates it with Pydantic and loads the founder's **confirmed** strategic context.
3. `domain/` computes capacity facts deterministically (e.g. 10 of 15 h = 66.7%).
4. `orchestration/` asks the model for arguments and a proposed verdict, passing the
   computed facts as given inputs.
5. Model output is parsed into a strict schema; invalid output is rejected or retried,
   never trusted as-is.
6. The API returns a **proposal**. A separate, explicit approval call records the final
   decision.

## Security posture

### In place [Built]

- No secrets in the repository; `.env*` git-ignored except `.env.example` (placeholders).
- Directories for local founder data (`local-data/`, `uploads/`) git-ignored.
- Strict settings validation; production disables API docs.
- Health response exposes no configuration.
- HTTP security headers on the web app, including a production Content-Security-Policy
  that allows only this origin (no third-party scripts, fonts or connections; the 3D
  scene generates its own lighting), `frame-ancestors 'none'` and
  `Cross-Origin-Opener-Policy: same-origin`.
- **The API is private when deployed** (ADR-036): on Vercel it has no public route and
  is reached only by the web app's server through a service binding.
- **A per-visitor limit on AI runs** (12 per 10 minutes, per server instance) in the
  Server Actions that call the model, so one visitor cannot use up the shared free
  quota. The free parts of the app are never limited.
- CI fails on known vulnerabilities: `npm audit --omit=dev --audit-level=high` and
  `pip-audit`.
- Strict request schemas: unknown fields rejected, strict integers, length limits, and
  error bodies that never echo input. Founder text is rendered as React text, never HTML.
- Draft ids, the only key to a draft, are shortened in API access logs and web error logs.
- Server Actions re-validate every id and version they receive and rely on Next.js's
  built-in Origin check against cross-site form posts. Draft pages are `noindex`.
- CI runs with read-only repository permissions.

### Known limitations

- No authentication or authorisation. A strategic context's random UUID is the only key
  to it; anyone with the link can read, edit or confirm it. Acceptable for a demo with
  synthetic data only.
- The CSP allows `'unsafe-inline'` scripts (Next.js's inline bootstrap, without nonces).
  Nonces would make every page dynamic; worth it once real user content is rendered.
- No CORS configuration on the API, so browsers on other origins cannot call it. This is
  intentional: the web app calls the API from its server (ADR-013).
- The AI-run limit is per serverless instance, so it slows abuse rather than stopping
  it; a platform rate limit (Vercel Firewall) would be shared. No API request-size limit
  (field limits bound accepted values; Next.js caps Server Action bodies at 1 MB). No
  uploads exist yet.
- Locally, setups live in process memory (lost on restart); deployed, in a private Blob
  store (ADR-036). Vercel's own request logs show full paths, which include setup ids:
  they are visible only to the project's owners.
- No automated secret scanning in CI yet (a manual scan of the code and history found no
  keys on 2026-12-08).
- No Python lockfile: only direct dependencies are pinned, so transitive versions resolve
  at install time.
- GitHub Actions are pinned to mutable `@v7` tags rather than commit SHAs.
- Prompt injection (M3.1): founder text is sent only as a JSON data document, separate
  from the instructions; each role is told to treat it as data. Output is schema-checked
  and then checked by deterministic rules. The model has no tools and can change nothing.
  This reduces the risk but cannot rule it out: a manipulated review is still only a
  proposal that the founder must judge.
- Each live review sends the founder's context and proposal to the selected provider:
  Gemini (default), Groq, or OpenAI (with `store=False`). Free tiers may let the provider
  use requests to improve its models. Only use synthetic or non-confidential data until
  the owner accepts this.
