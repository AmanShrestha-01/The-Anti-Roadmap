# The Anti-Roadmap

AI-assisted strategic decision support for early-stage technology founders. It acts as a
constructive, skeptical cofounder: it reviews commitments against the founder's goal and
real weekly capacity, then recommends **DO**, **DEFER** or **DROP** with evidence,
uncertainty and opportunity cost. The founder approves every final decision.

Built for the HETIC AI Agents for Founders Challenge 2026.

> **Status: Milestone 1 (foundation).** What exists today is a landing page, an API
> service with a `/health` endpoint, tests and a GitHub Actions CI workflow (passing for the
> initial commit). **No AI, database, uploads, authentication or prioritisation logic
> exists yet.** See
> [docs/ROADMAP.md](docs/ROADMAP.md) for what is built and what is planned.

## Repository layout

```
apps/web/          Next.js 16 (App Router, TypeScript, Tailwind v4): landing page
services/api/      FastAPI + Pydantic service: /health endpoint and pytest suite
docs/              Product, architecture, roadmap, decisions, testing and hackathon notes
.github/workflows/ CI: lint, type-check, test and build for both apps
CLAUDE.md          Engineering standards for humans and coding agents
Makefile           Convenience wrappers around the commands below
```

## Prerequisites

| Tool    | Version                    | Notes                                         |
| ------- | -------------------------- | --------------------------------------------- |
| Node.js | 26 (see `.nvmrc`)          | Next.js 16 needs Node 20.9 or newer           |
| npm     | 11+                        | ships with Node                               |
| Python  | 3.12 (see `.python-version`) | 3.12 or 3.13 are supported                  |
| make    | any                        | optional; every target is a plain command too |

## Setup

```bash
git clone https://github.com/AmanShrestha-01/The-Anti-Roadmap.git
cd The-Anti-Roadmap
cp .env.example .env          # optional; only `make dev-api` reads it (see below)
make install                  # or run the two blocks below by hand
```

Without `make`:

```bash
# Web
cd apps/web && npm ci

# API
cd services/api
python3.12 -m venv .venv
.venv/bin/pip install --upgrade pip
.venv/bin/pip install -e ".[dev]"
```

## Run locally

```bash
make dev-web   # http://localhost:3000  (cd apps/web && npm run dev)
make dev-api   # http://localhost:8000  (cd services/api && .venv/bin/uvicorn anti_roadmap_api.main:app --reload)
```

About `.env`: the API does not load `.env` files itself. It reads `API_*` variables from
the process environment. `make dev-api` exports the root `.env` into the shell before
starting Uvicorn; if you run Uvicorn directly, set variables in the shell instead, for
example `API_ENV=production .venv/bin/uvicorn anti_roadmap_api.main:app`. The web app
reads no environment variables in Milestone 1.

Check the API is up:

```bash
curl http://localhost:8000/health
# {"status":"ok","service":"anti-roadmap-api","version":"0.1.0"}
```

Interactive API docs are at http://localhost:8000/docs unless `API_ENV=production`.

## Tests and checks

`make check` runs the same checks as the CI workflow (CI additionally smoke-tests a running
Uvicorn server). Known open engineering risks are listed in
[docs/ROADMAP.md](docs/ROADMAP.md#known-open-risks). Individually:

| Check                 | Command                                                       |
| --------------------- | ------------------------------------------------------------- |
| Web lint              | `cd apps/web && npm run lint`                                 |
| Web type-check        | `cd apps/web && npm run typecheck`                            |
| Web production build  | `cd apps/web && npm run build`                                |
| API lint + format     | `cd services/api && .venv/bin/ruff check . && .venv/bin/ruff format --check .` |
| API type-check        | `cd services/api && .venv/bin/mypy` (source and tests)        |
| API tests             | `cd services/api && .venv/bin/pytest`                         |

See [docs/TESTING.md](docs/TESTING.md) for what is and isn't covered.

## Documentation

- [docs/PRODUCT.md](docs/PRODUCT.md): the problem, users, workflows and outputs
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): current and planned structure
- [docs/ROADMAP.md](docs/ROADMAP.md): milestones, built vs planned
- [docs/DECISIONS.md](docs/DECISIONS.md): architecture decision log
- [docs/TESTING.md](docs/TESTING.md): test strategy and commands
- [docs/HACKATHON.md](docs/HACKATHON.md): challenge context and demo scenario
- [docs/LEARNING_NOTES.md](docs/LEARNING_NOTES.md): concepts explained for reviewers and learners

## Security

Never commit `.env` files, API keys or real founder data. `.gitignore` excludes them, and
`.env.example` contains placeholders only. Known limitations are listed in
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#security-posture).
