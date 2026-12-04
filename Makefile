# Root task runner. Every target is a thin wrapper around the per-app commands
# documented in README.md, so either can be used.

PYTHON ?= python3.12
WEB := apps/web
API := services/api

.PHONY: help install install-web install-api dev-web dev-api \
        lint typecheck test build check e2e

help:
	@echo "install    Install web (npm ci) and API (venv + pip) dependencies"
	@echo "dev-web    Run the Next.js dev server on http://localhost:3000"
	@echo "dev-api    Run the FastAPI dev server on http://localhost:8000"
	@echo "lint       ESLint (web) + Ruff lint and format check (API)"
	@echo "typecheck  tsc (web) + mypy --strict (API)"
	@echo "test       Web unit tests (node --test) + pytest (API)"
	@echo "build      Production build of the web app"
	@echo "check      Lint, typecheck, unit tests and build (the fast CI jobs)"
	@echo "e2e        Playwright browser tests against real FastAPI + Next.js (needs install)"

install: install-web install-api

install-web:
	cd $(WEB) && npm ci

install-api:
	cd $(API) && $(PYTHON) -m venv .venv && .venv/bin/pip install --upgrade pip && .venv/bin/pip install -e ".[dev]"

dev-web:
	cd $(WEB) && npm run dev

# Loads the root .env, if present, before starting the API.
dev-api:
	set -a; [ -f .env ] && . ./.env; set +a; cd $(API) && .venv/bin/uvicorn anti_roadmap_api.main:app --reload --port 8000

lint:
	cd $(WEB) && npm run lint
	cd $(API) && .venv/bin/ruff check . && .venv/bin/ruff format --check .

typecheck:
	cd $(WEB) && npm run typecheck
	cd $(API) && .venv/bin/mypy

test:
	cd $(WEB) && npm test
	cd $(API) && .venv/bin/pytest

build:
	cd $(WEB) && npm run build

check: lint typecheck test build

# Browser tests: installs Playwright's Chromium if missing, builds the web app, then
# starts Uvicorn and `next start` on dedicated ports (see apps/web/playwright.config.ts).
e2e:
	cd $(WEB) && npx playwright install chromium && npm run test:e2e
