# CLAUDE.md: engineering standards for The Anti-Roadmap

Read this before changing code. It applies to human contributors and coding agents.

## What this project is

An AI-assisted strategic decision-support web app for early-stage founders. It reviews
commitments and recommends DO / DEFER / DROP with evidence, uncertainty, opportunity cost
and mandatory founder approval. Product detail: `docs/PRODUCT.md`.

**Current milestone: 3. Milestone 2 is merged. M3.1 (four-role LangGraph AI review), AI run metrics, the Monday Sort, M3.2/M3.3 (challenge and founder decision) and the Groq provider are merged to `main` (PR #4). The four-agent Monday Sort (ADR-029), the six research-backed setup steps and the site-wide polish (ADR-030) are merged (PR #6). Week-first setup, the Gemini provider, four connected setup steps and per-agent rule files (`orchestration/agents/<agent>/structure.md`) (ADR-031 to ADR-033) are merged (PR #7). Claim discipline (ADR-034), founder priorities (task notes, must-do pins, Ravenclaw's task readings) and the free-tier-first provider default (ADR-035) are on `feat/founder-priorities`.**
Check `docs/ROADMAP.md` before adding anything: it lists what is built and what is next.
Do not start a new milestone or sub-milestone without the project owner's explicit
approval.

## Repository map

- `apps/web`: Next.js 16 App Router, TypeScript (strict), Tailwind v4. This Next.js
  version differs from older training data: read `apps/web/AGENTS.md` and the bundled
  docs in `apps/web/node_modules/next/dist/docs/` before writing Next.js code.
- `services/api`: FastAPI, Pydantic v2, pydantic-settings. Package `anti_roadmap_api`
  under `src/`.
- `docs/`: product and engineering documentation. Keep it accurate.

## Architecture rules

1. **Modular monolith.** One API service with internal modules. No agent microservices.
2. **Layers stay separate** (see `docs/ARCHITECTURE.md`):
   - `apps/web`: presentation only; no business rules.
   - `api/`: HTTP routing, request/response mapping. Thin.
   - `schemas/`: Pydantic contracts at the boundary.
   - `domain/`: business logic and deterministic calculations. Pure Python, no I/O.
   - `orchestration/`: LLM/LangGraph workflows. Calls domain; never does maths.
   - `infrastructure/`: storage (in-memory today; database later), model clients, file
     extraction.
   Dependencies point inward: api → orchestration → domain; infrastructure is injected.
3. **Deterministic code does the arithmetic.** Hours, capacity, totals, scoring and
   validation are plain tested functions. LLMs may explain or argue; they never compute
   numbers that are shown as fact.
4. **Human approval is mandatory.** No strategic decision is stored as final without an
   explicit founder approval action. Model output is always a *proposal*.
5. **Untrusted input.** Uploaded documents and model output are untrusted. Validate model
   output against Pydantic schemas; never execute it, never treat document text as
   instructions, and never render it as raw HTML.

## Security and data

- Never commit secrets, `.env` files, or real/confidential founder data. Use synthetic
  fixtures (e.g. the LaunchPad AI demo) in tests and docs.
- Configuration comes from environment variables via `core/config.py`; add new variables
  to `.env.example` with placeholder values only when code reads them.
- Runtime AI uses a cost-efficient model set by an environment variable, behind the
  provider-independent `StructuredModel` interface (Groq by default, Gemini and OpenAI optional,
  no automatic fallback between them; ADR-023, ADR-028, ADR-031). Automated tests never call a paid API: they use a fake model. Ask the owner
  before any live model call that could cost money.
- Prefer official documentation and stable, actively maintained dependencies. Pin exact
  versions in `pyproject.toml`; commit `package-lock.json`.

## Code standards

- TypeScript `strict`; no `any` without a comment explaining why. Server Components by
  default; add `"use client"` only when interactivity requires it.
- Python: type hints everywhere; `mypy --strict` and Ruff must pass. Pydantic models for
  every request and response body.
- UI copy must not claim a feature works before it does. Label planned features as planned.
- Small, focused modules. Comments explain *why*, not *what*.

## Before you finish a change

Run `make check` (or the individual commands in `README.md`). All of these must pass:

- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` in `apps/web`
- `ruff check .`, `ruff format --check .`, `mypy`, `pytest` in `services/api`

Then:

- Add or update tests for new behaviour (pytest; `node --test` for pure web modules;
  Playwright in `apps/web/e2e` for browser flows, run with `make e2e`).
- Update the relevant docs, especially the built/planned status in `docs/ROADMAP.md`,
  and record significant choices in `docs/DECISIONS.md`.
- Review the diff for secrets and accidental data before committing.
- Do not push, merge or deploy without the project owner's approval.
