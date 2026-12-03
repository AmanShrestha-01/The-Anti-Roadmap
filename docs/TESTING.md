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
| `test_capacity_domain.py` | Pure capacity maths (66 tests). **LaunchPad AI:** 12 h allocated, 3 h remaining, 22 h total, 7 h shortfall, all added by the proposal, and 7 h to displace. **Shortfall split:** a proposal larger than the whole week gets no displacement figure plus an exact unavoidable shortfall, also on top of existing overload. Existing overload is kept separate from what the proposal adds, and overload with a 0 h proposal adds nothing. **Boundaries:** exact fit, a proposal equal to capacity, zero capacity, empty lists, zero-hour work. **Exhaustive grid:** for every small combination it checks that the shortfall equals the existing overage plus the added shortfall, that the added shortfall is between 0 and the proposal's hours, that the displacement figure is possible, sufficient and minimal (or absent exactly when the proposal alone exceeds capacity), and that the unavoidable part is max(proposal − capacity, 0). **Missing estimates:** bounds, "at most 0 h" normalised to exact 0 h, and the added shortfall becomes exact once it equals the proposal. Also quarter-hour conversion; ISO weeks (W53 only in long years, ASCII digits only, so Arabic-Indic, Persian, fullwidth, Devanagari and superscript numerals are refused); the confirmed-context, version, duplicate-id and week-mismatch rules; explanation wording (no "at least 0 h", existing overload explained apart from the proposal); and the absence of any verdict |
| `test_capacity_api.py` | The endpoint end to end (49 tests). **Results:** LaunchPad figures, including `added_shortfall` and `unavoidable_shortfall`; traceability to the context and its version; `recommendation: null`; repeated calls give identical results and leave the context unchanged. **Scenarios:** a proposal alone over capacity (`minimum_displacement: null`, 5 h unavoidable, no wording that suggests displacement helps); a proposal equal to capacity; existing overload not attributed to the proposal; exact fit; zero work; quarter hours; missing estimates; explanations without "at least 0 h" or "at most 0 h". **Errors:** a draft context (409 `context_not_confirmed`), a stale version (409, message without "draft"), an unknown context (404). **Invalid input:** hours (non-quarter, negative → "Enter 0 or more.", over 168 → "Enter 168 or less.", strings, booleans, lists); weeks, including lookalike numerals; commitment fields; plain-language limit messages for a long description, too many commitments and version 0; duplicate ids; week mismatch; the no-echo rule |
| `test_log_redaction.py` | Draft ids in Uvicorn access-log records are shortened to 8 characters; other fields kept; the filter is installed once |

220 tests (8 from Milestone 1, 97 for M2.1, 115 for M2.2). pytest runs with `filterwarnings = error`, so any new deprecation warning fails
the suite.

### Web (`apps/web`, `node --test`)

| Test file | What it checks |
| --------- | -------------- |
| `src/lib/strategic-context/outcomes.test.ts` | Fetch errors are classified (timeout, refused, reset); after a timeout, dropped connection, 5xx or unreadable answer, create/save/confirm messages say the outcome is unknown and never "not saved"; refused connections say nothing was written; load failures never mention saving; draft ids are redacted; capacity-check failures say nothing was changed |
| `src/lib/capacity/form.test.ts` | Form → request mapping for the capacity check (LaunchPad, skipped blank rows, rows with hours but no description still sent), hours parsing (blank → no estimate, negative numbers sent as numbers so the API explains the range, other text forwarded for the API to reject), API field paths mapped back to the right input |
| `src/lib/capacity/present.test.ts` | **Rows:** the result rows the page builds from the API's figures, with no arithmetic. A proposal larger than the week is shown as "None would be enough", never as a displacement figure. Existing overload is shown apart from what the proposal adds. An exact fit has no added-shortfall row. "At least 0 h" is shown as "Unknown (0 h estimated)". **Announcements:** the live-region text for a result and for out-of-date figures. **Labels:** a unique accessible name for every commitment field. **Shape check:** it requires the new shortfall fields and rejects a non-null recommendation |

39 tests (21 from M2.1, 18 for M2.2). Components and pages are covered by the browser checks below until Playwright.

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

## M2.2 capacity checks: builder-reported, not independently verified

Everything in this section was run by the builder. The automated tests in the tables
above live in the repository, run in `make check`, and will run in CI once pushed. The
checks below used temporary scripts kept outside the repository. They are not part of
`make check` or CI, and nobody has re-run them independently. Treat their results as the
builder's report until Playwright tests or an independent verifier cover the same
ground.

**First M2.2 build.** The builder ran real-HTTP and headless-Chrome scripts against the
capacity page, but their output was not kept, so no results are recorded here. The
independent verifier then rated M2.2 PASS WITH ISSUES. The correction pass below
addresses its findings.

**Correction pass (2026-12-02).** Run against Uvicorn and `next start` (a production
build, with `API_BASE_URL` pointing at that Uvicorn), with a newly created and confirmed
LaunchPad AI context (15 h a week).

- **Real HTTP, a stdlib Python script (20 of 20 passed):**
  - LaunchPad AI: 12 h allocated, 3 h remaining, 22 h total, 7 h short (all added by
    the proposal), 7 h to displace, 0 h unavoidable, `recommendation: null`.
  - A proposal of 20 h: 17 h short, `minimum_displacement: null`, 5 h unavoidable, and
    the explanation says displacement cannot make it fit.
  - Existing work of 18 h with a 1 h proposal: 3 h already over, 1 h added, 4 h short,
    4 h to displace. Existing work of 18 h with a 20 h proposal: 23 h short (3 h already
    over plus 20 h added), 5 h unavoidable, no displacement figure.
  - Exact fit, and a proposal equal to capacity (12 h to displace).
  - With missing estimates the explanation never says "at least 0 h" or "at most 0 h".
  - Weeks in Arabic-Indic, fullwidth and Devanagari digits are refused (422).
  - Range and length messages: "Enter 0 or more.", "Enter 168 or less.", "Use at most
    200 characters."
  - A stale version gets 409 with no "draft" in the message. An unconfirmed context gets
    409 `context_not_confirmed`.
  - The confirmed context is unchanged after all the checks.
- **Headless Chrome over the DevTools protocol (36 of 36 passed):**
  - **Labels:** all 14 commitment fields have unique accessible names from Chrome's
    accessibility tree, such as "Existing commitment 1: What is the work?", and their
    labels are visible.
  - **Results:** the LaunchPad AI, proposal-larger-than-the-week, existing-overload,
    exact-fit and unknown-estimate results are shown as the API returned them.
  - **Announcements:** the result is announced through a status region that is always
    in the page. Repeating an identical check still changes that region's text.
  - **Out-of-date marking:** typing in an input marks the result as out of date and
    announces it, without moving focus. The next check clears the mark.
  - **Invalid input:** focus moves to the invalid field, all values are kept and the
    API's message is shown. A negative number now gets "Enter 0 or more." The first run
    of the script caught the old "Enter the hours as a number" message, which led to the
    `hoursValue` change.
  - **Other pages:** a draft context asks to be confirmed first, and an unknown context
    shows "This strategic context doesn't exist", without the word "draft".
  - **Layout:** no horizontal overflow at 375, 768 and 1440 px with a result shown, and
    no browser errors.
- **Not checked:** behaviour without JavaScript, a real screen reader (the
  announcements were read from the DOM, not heard), and the API down during a capacity
  check.

## Not yet covered [Planned]

- **Web automated tests.** Playwright tests of the landing page, the intake flow and the capacity check are
  planned for later in Milestone 2; the checks above are manual until then.
- **Verdict rules**: no DO / DEFER / DROP logic exists yet (Milestone 3). Capacity
  calculations are covered by an exhaustive small-value grid rather than a
  property-based testing library, to avoid a new dependency.
- **LLM behaviour.** Tests will use a fake model client for determinism; a small evaluation
  set of scenarios (including LaunchPad AI) will check that model output validates against
  schemas and that injected instructions in documents are ignored.
- Coverage reporting, secret scanning and dependency audit in CI.

## Conventions

- Tests use synthetic data only. Never use real founder documents as fixtures.
- Arrange / act / assert, one behaviour per test, descriptive names.
- Build apps with `create_app(Settings(...))` rather than mutating global state.
