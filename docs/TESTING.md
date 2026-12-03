# Testing

## Current coverage [Built]

### API (`services/api/tests`, pytest)

| Test file         | What it checks                                                                 |
| ----------------- | ------------------------------------------------------------------------------ |
| `test_health.py`  | `/health` returns 200 with the exact JSON contract; `POST /health` → 405; unknown route → 404 |
| `test_config.py`  | `API_ENV` defaults to `development`; reads the prefixed env var; rejects unknown values; `/docs` and `/openapi.json` available outside production and 404 in production while `/health` still works |
| `test_strategic_context_domain.py` | Pure rules: de-duplication, deadline window (past, today, five-year edge) and its time-zone boundaries (UTC−12 and UTC+14 edges, non-UTC clocks, naive clock refused), draft creation, revision and confirmation, stale versions, edits after confirmation, error messages that carry only an 8-character id prefix |
| `test_memory_repository.py` | Store/get, compare-and-set conflicts leave stored data unchanged, not-found, eviction order, capacity guard |
| `test_strategic_context_api.py` | Create (201, trimming, de-duplication, optional fields); 16 invalid-value cases, unknown fields, malformed JSON and the no-echo rule (422), including free-text and 5,000-character keys and a bounded list of problems; a date that is still today west of UTC is accepted; read (200/404/invalid id); revise (version bump, 409 on stale version, field paths); confirmation (only the JSON boolean `true`: missing, `false`, `null`, `1`, `1.0`, `"true"`, `"yes"`, `[true]` and extra `status`/`confirmed_at` fields are refused; 409 when stale or already confirmed); LaunchPad AI end-to-end |
| `test_log_redaction.py` | Draft ids in Uvicorn access-log records are shortened to 8 characters; other fields kept; the filter is installed once |

105 tests (8 from Milestone 1, 97 for M2.1). pytest runs with `filterwarnings = error`, so any new deprecation warning fails
the suite.

### Web (`apps/web`, `node --test`)

| Test file | What it checks |
| --------- | -------------- |
| `src/lib/strategic-context/outcomes.test.ts` | Fetch errors are classified (timeout, refused, reset); after a timeout, dropped connection, 5xx or unreadable answer, create/save/confirm messages say the outcome is unknown and never "not saved"; refused connections say nothing was written; load failures never mention saving; draft ids are redacted |

21 tests. Components and pages are covered by the browser checks below until Playwright.

### Static checks

| App  | Tool                 | Command                          |
| ---- | -------------------- | -------------------------------- |
| web  | ESLint (Next config), zero warnings allowed | `npm run lint`        |
| web  | TypeScript strict (after `next typegen`)     | `npm run typecheck`   |
| web  | Unit tests (Node's test runner)              | `npm test`            |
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

## Manual end-to-end verification of M2.1

Run against real servers (Uvicorn and `next start`, production build), with headless
Google Chrome driven over the DevTools protocol by a throwaway script outside the repo.
Not part of CI.

- Invalid input the browser allows (team size 0, capacity 0 and 150, past deadline) is
  rejected by the API and shown next to the field; typed values, including the stage
  choice, survive the failed submit; no draft is created.
- A valid submit redirects to `/intake/[id]`; the summary matches the API's structured
  draft (de-duplicated lists, version 1).
- Unsaved edits disable confirmation; Discard restores the saved values; a valid save
  creates version 2; a save based on a stale version shows a conflict message and does
  not overwrite.
- Confirmation is refused by the Server Action when the checkbox is bypassed; with it
  ticked, the API records `confirmed` and refuses later edits (409).
- Unknown or malformed draft URLs show the not-found page.
- **API unreachable** (stopped, so the connection is refused): the request was never
  sent, so the form says the service "is not reachable right now" and that the draft
  was not created. It keeps the input. The draft page shows a load error.
- **API timeout** (the API accepts the connection but sends no answer within the 5 s
  client timeout): the write may still have been applied, so the outcome is unknown.
  Create, save and confirm say "We can't tell whether…" and never "not saved". A
  dropped connection, a 5xx answer and an unreadable answer are treated the same way.
  Loads that fail are worded as load failures and never mention saving.

### Recovery after an unknown outcome ("Check the saved draft")

After a save or confirmation with an unknown outcome, the draft page offers **Check the
saved draft**. Nothing is retried automatically.

1. The button calls a read-only Server Action that fetches the draft's current version
   and status. The page does not re-render, so whatever the founder typed stays in the
   form.
2. **Confirmed:** the page says the confirmation was recorded, or that the draft can no
   longer be edited, and offers **Show the latest version**.
3. **Newer version:** the page says which version is saved now and offers **Show the
   latest version**, so the founder can see whether it contains their changes.
4. **Same version as before:** the page says the changes (or the confirmation) are not
   in the saved draft yet. A write that timed out may still be completing, so the page
   suggests checking again in a moment. It does not offer to replace the form. Saving
   or confirming again is safe because the request carries the old version: if the
   first attempt landed, the API refuses the repeat (409) instead of applying it twice.
5. **Create has no check step.** There is no id yet, so the form keeps the answers and
   says that submitting again at worst leaves an unused draft behind.

The independent verifier's browser run (a throwaway script outside the repo, using a
proxy that delays, drops or fails API calls) observed the following:

- A save timed out after about 5 s with the "can't tell" message. The typed value was
  kept and exactly one `PUT` was sent.
- The check sent only `GET` requests, reported the current version and kept the typed
  value.
- When the version had not changed, no "Show the latest version" button appeared.
- A confirmation with an unknown outcome checked as "recorded".
- A refused connection said "not created".

The wording that step 4 now uses for "same version" has not been run in a browser. It is
covered only by type-check, lint and build.
- No horizontal overflow at 375, 768 and 1440 px on both intake pages; no browser errors.

## Not yet covered [Planned]

- **Web automated tests.** Playwright tests of the landing page and the intake flow are
  planned for later in Milestone 2; the checks above are manual until then.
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
