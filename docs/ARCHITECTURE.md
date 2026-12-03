# Architecture

> **Built vs planned.** Sections are marked **[Built]** (exists in this repository and is
> tested) or **[Planned]** (design intent, not implemented). Milestone 1 builds only the
> foundation.

## Overview

A **modular monolith**: one Next.js front end and one FastAPI back end. Inside the back
end, responsibilities are separated into layers rather than into separate services. A
hackathon-scale team gets clear boundaries without the operational cost of distributed
agents (see [DECISIONS.md](DECISIONS.md), ADR-001).

```
┌──────────────────────────┐   HTTPS/JSON    ┌───────────────────────────────────────────┐
│ apps/web  (Next.js)      │ ──────────────▶ │ services/api  (FastAPI)                   │
│ presentation only        │   [Planned]     │                                           │
│ [Built: landing page]    │                 │  api/            HTTP routers   [Built]   │
└──────────────────────────┘                 │  schemas/        Pydantic I/O   [Built]   │
                                             │  core/           config         [Built]   │
                                             │  orchestration/  LangGraph      [Planned] │
                                             │  domain/         rules + maths  [Planned] │
                                             │  infrastructure/ DB, LLM, files [Planned] │
                                             └───────────────────────────────────────────┘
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
- The web app does **not** call the API yet.

### services/api

- FastAPI 0.165, Pydantic 2.14, pydantic-settings, served by Uvicorn.
- `main.py` exposes `create_app(settings)`, an application factory, so tests can build
  the app with explicit settings instead of relying on process environment.
- `core/config.py`: typed `Settings` read from `API_*` environment variables. `API_ENV`
  is validated as `development | test | production`; an unknown value fails at startup.
- `api/health.py`: `GET /health` returns `{"status","service","version"}` with a Pydantic
  response model. It checks no dependencies (none exist yet).
- OpenAPI docs (`/docs`, `/openapi.json`) are disabled when `API_ENV=production`.

### Tooling

- CI (`.github/workflows/ci.yml`): web lint, type-check, build; API Ruff, mypy strict,
  pytest, and a live `/health` smoke test. Passed on GitHub for the initial commit.
- Root `Makefile` wraps all commands.

## Target design [Planned]

| Layer            | Responsibility                                                                 | Must not                         |
| ---------------- | ------------------------------------------------------------------------------ | -------------------------------- |
| `apps/web`       | Forms, review screens, approval UI                                             | Hold business rules              |
| `api/`           | Routing, auth, mapping requests to use cases                                   | Contain logic or call LLMs directly |
| `schemas/`       | Request/response and LLM-output contracts                                      | Import infrastructure            |
| `domain/`        | Strategic context, commitments, capacity maths, verdict rules, approval state  | Perform I/O or call models       |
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
- Baseline HTTP security headers on the web app.
- CI runs with read-only repository permissions.

### Known limitations

- No authentication or authorisation (no user data exists yet).
- No Content-Security-Policy on the web app yet; to be added before user content or
  third-party scripts are rendered.
- No CORS configuration on the API, so browsers on other origins cannot call it. This is
  intentional until the web app integrates with it.
- No rate limiting, request size limits or upload validation (no uploads exist yet).
- No automated secret scanning or dependency auditing in CI yet; a manual review was done
  for Milestone 1.
- No Python lockfile: only direct dependencies are pinned, so transitive versions resolve
  at install time.
- GitHub Actions are pinned to mutable `@v7` tags rather than commit SHAs.
- No prompt-injection defences yet, because no LLM integration exists. Planned approach:
  treat documents as data within delimited context, validate all model output against
  schemas, never grant the model tools that act without approval.
