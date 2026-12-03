# Testing

## Current coverage [Built]

### API (`services/api/tests`, pytest)

| Test file         | What it checks                                                                 |
| ----------------- | ------------------------------------------------------------------------------ |
| `test_health.py`  | `/health` returns 200 with the exact JSON contract; `POST /health` → 405; unknown route → 404 |
| `test_config.py`  | `API_ENV` defaults to `development`; reads the prefixed env var; rejects unknown values; `/docs` and `/openapi.json` available outside production and 404 in production while `/health` still works |

8 tests. pytest runs with `filterwarnings = error`, so any new deprecation warning fails
the suite.

### Static checks

| App  | Tool                 | Command                          |
| ---- | -------------------- | -------------------------------- |
| web  | ESLint (Next config), zero warnings allowed | `npm run lint`        |
| web  | TypeScript strict (after `next typegen`)     | `npm run typecheck`   |
| web  | Production build (also type-checks)          | `npm run build`       |
| api  | Ruff lint (incl. bandit `S` security rules)  | `ruff check .`        |
| api  | Ruff formatter                               | `ruff format --check .` |
| api  | mypy `--strict` with the Pydantic plugin, over `src/` and `tests/` | `mypy` |

### CI

`.github/workflows/ci.yml` is configured to run all of the above on every push to `main`
and every pull request, plus a smoke test that starts Uvicorn and polls `/health`.

**Status:** the first run, for the initial commit `ecbe51b` ([run 47010440570](https://github.com/AmanShrestha-01/The-Anti-Roadmap/actions/runs/47010440570),
2026-12-03 UTC), passed both jobs. Web: `npm ci` (0 vulnerabilities), lint, type-check,
build. API: Ruff lint and format, mypy over 12 files, 8 pytest tests, and the Uvicorn
`/health` smoke test. Every later commit gets its own run; check the Actions tab rather
than assuming a commit passed.

## Running tests

```bash
make check                                  # everything
cd services/api && .venv/bin/pytest -v      # API tests only
```

## Manual verification done for Milestone 1

Last run 2026-12-02 (correction pass). These are manual checks; none run in CI.

- `make dev-api` (no `.env`): `/health` 200, `/docs` 200. With a temporary
  `.env` containing `API_ENV=production`: `/health` 200, `/docs` and `/openapi.json` 404.
  Plain `uvicorn` with that `.env` present still served `/docs` (200), confirming the API
  does not read `.env` itself.
- `curl -I` against `next start`: 200 with `X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy` and `Permissions-Policy`; no `X-Powered-By`. Unknown route: 404.
- Headless Google Chrome driven over the DevTools protocol (a throwaway script outside
  the repo) at 375, 768 and 1440 px: `scrollWidth` equals the viewport at every width,
  no unclipped overflowing elements, nav hidden below 768 px, hero single-column below
  1024 px and two-column at 1440 px. Screenshots reviewed by eye.

## Not yet covered [Planned]

- **Web automated tests.** There is no interactive behaviour to test yet. Playwright
  end-to-end tests arrive with the first form (Milestone 2), starting with a landing-page
  smoke test and an accessibility check.
- **Domain unit tests**: exhaustive tests for capacity calculations and verdict rules
  (Milestone 2), including property-based tests for edge cases (zero capacity, hours >
  capacity).
- **LLM behaviour.** Tests will use a fake model client for determinism; a small evaluation
  set of scenarios (including LaunchPad AI) will check that model output validates against
  schemas and that injected instructions in documents are ignored.
- Coverage reporting, secret scanning and dependency audit in CI.

## Conventions

- Tests use synthetic data only. Never use real founder documents as fixtures.
- Arrange / act / assert, one behaviour per test, descriptive names.
- Build apps with `create_app(Settings(...))` rather than mutating global state.
