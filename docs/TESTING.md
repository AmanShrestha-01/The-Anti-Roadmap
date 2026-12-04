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
| `src/lib/demo/simulate.test.ts` | **Prototype only.** The fixed scenario's hours agree with each other and with the capacity check's LaunchPad AI figures; the initiative form requires every field but evidence and accepts 0.25 to 80 hours only; edited fields are named against the sample; the one scripted counterevidence case (blocked signups) revises the sample verdict and anything else leaves it; accepted vs overridden; the capacity outcome for each choice |
| `src/lib/capacity/present.test.ts` | **Rows:** the result rows the page builds from the API's figures, with no arithmetic. A proposal larger than the week is shown as "None would be enough", never as a displacement figure. Existing overload is shown apart from what the proposal adds. An exact fit has no added-shortfall row. "At least 0 h" is shown as "Unknown (0 h estimated)". **Announcements:** the live-region text for a result and for out-of-date figures. **Labels:** a unique accessible name for every commitment field. **Shape check:** it requires the new shortfall fields and rejects a non-null recommendation |

47 tests (21 from M2.1, 18 for M2.2, 8 for the UI prototype). These cover pure modules only. Components and pages
are exercised only by the Playwright tests below, and only for the pages and interactions
listed there.

### Browser (`apps/web/e2e`, Playwright) [M2.3]

Playwright 1.65.2 with its bundled Chromium. The tests run against the real services:
Uvicorn serving FastAPI, and `next start` serving the production build. Each test
creates its own strategic context through the API, so tests share no state and run on 2
workers. There are no retries and no sleeps: waiting is done with Playwright's
auto-waiting assertions. Traces, screenshots and videos are off, so form contents are
not kept in artifacts. A global setup first checks that the "closed" API port (8798)
refuses a connection, and stops the run with a clear error if anything is listening there.

**Exactly what is covered:**

| Page | Interactions exercised |
| ---- | ---------------------- |
| `/` (landing) | Loaded only, for the overflow check at 375 and 1440 px. No content or links are asserted. |
| `/intake` | Filling every required field and the constraints field (target date and other goals are left empty); "Create draft"; the API's field errors for team size and capacity; focus on the first invalid field; values kept; the "not reachable" alert when the API is down; overflow. |
| `/intake/[id]`, draft | The version line; the summary's weekly capacity; editing capacity and the goal; confirmation disabled while edits are unsaved; "Save changes" (success and version conflict); the acknowledgement checkbox; "Confirm strategic context". "Discard edits", "Check the saved draft" and the timeout messages are **not** exercised. |
| `/intake/[id]`, confirmed | The "Strategic context confirmed." heading after confirming; overflow. Its links are not followed. |
| `/intake/[id]`, API down | The load-error heading; no version shown. |
| `/intake/[id]/capacity` | Week, up to 3 existing rows and the proposal; "Check capacity"; the LaunchPad AI figures; the status announcement; the out-of-date mark after an edit; a field error with focus; overflow with a result; the load-error heading when the API is down. Other result states (a proposal larger than the week, existing overload, missing estimates, exact fit) are **not** exercised in the browser; they are covered by the API and unit tests. |
| `/demo`, `/demo/dashboard`, `/demo/evaluate`, `/demo/review`, `/demo/outcome` (prototype) | The whole journey at the default desktop size: the landing heading and demo label; the hero's "Try adding" toggle and its text; the dashboard heading and capacity bar; the initiative form with nothing filled in (alert, focus), then "Use sample initiative"; the scripted DEFER with its label and trade-off; unrecognised counterevidence (call unchanged); the scripted case (revised to DO, labelled); an override without a reason (alert), then with one; the outcome page; the decision listed on the dashboard. Overflow at 375 px on all five (review and outcome in their empty states). The scroll chapters and their DO/DEFER/DROP buttons, reviewer cards, edited-field notice, "Restart demo", the 3D animation and reduced motion are **not** asserted. |
| Not covered | `not-found` pages, the draft-context version of the capacity page ("Confirm your context first"), keyboard-only use, and any page not listed above. |

| Test file | Test | What it checks |
| --------- | ---- | -------------- |
| `intake.spec.ts` | Create, edit, confirm | Intake form → redirect to the draft (version 1) → unsaved edit disables confirmation → save gives version 2 → ticking the version 2 acknowledgement and confirming shows "Strategic context confirmed."; the API then holds `confirmed`, version 3, 12 h |
| | Invalid input: alert and field errors shown, focus on first invalid field, values kept, still on `/intake` | Team size 0 and capacity 0 (allowed by the browser, rejected by the API): `role="alert"` "Some fields need attention." (the `role` is what makes screen readers announce it; no screen reader was used); `aria-invalid` and error text on team size, error text on capacity; focus on team size; company, stage and constraints kept; URL still `/intake` |
| | Stale version | The API saves version 2 behind the page's back; saving from the page shows the conflict alert; the API still holds the other save (team size 3, goal unchanged); the typed value stays in the form |
| `capacity.spec.ts` | LaunchPad AI | Confirmed 15 h context; 4 + 5 + 3 h existing and a 10 h proposal give 15 h capacity, 12 h existing, 22 h total, 7 h over capacity (all added by the proposal), 7 h to displace; the status region announces the result; the "not a recommendation" note; editing an input marks the result out of date and announces it |
| | Invalid input | 1.3 h is rejected by the API: alert, `aria-invalid`, "Use quarter hours…" on the field, focus on it, all values kept, no result shown |
| `api-unavailable.spec.ts` | Intake with no API | A second `next start` points at a closed port: submitting says the service "is not reachable right now" and "your draft was not created", stays on `/intake`, keeps the answers |
| | Pages with no API | The draft page and the capacity page show their load-error headings; no version, form or result is shown |
| `demo.spec.ts` | Prototype journey | The click-through described in the coverage table above. No API is involved |
| | Prototype at 375 px | No horizontal overflow on the five prototype screens |
| `responsive.spec.ts` | 375 px and 1440 px | No horizontal overflow on `/`, `/intake`, a confirmed context's page and its capacity page, including with a capacity result shown |

11 tests (9 from M2.3, 2 for the UI prototype). Command: `make e2e` (or `cd apps/web && npm run test:e2e`). See "Running tests".

**Evidence (2026-12-03, local, macOS, Node 26.8.2, Python 3.12):**
- `make e2e`: 9 passed.
- `npx playwright test --repeat-each=10`: 90 of 90 passed, so every test ran 10 times.
- 3 back-to-back runs: 9 passed each time, with no process or port left behind.
- With a dummy server on port 3799, the run fails at startup ("not able to start")
  instead of testing the wrong server.
- With a dummy server on port 8798, the preflight stops the run (exit 1) with "port 8798
  must refuse connections … but it is accepting connections".
- After the review cleanup: `make check` passed, and `npm run test:e2e` gave 9 of 9.

Two problems in the first draft of the tests, both fixed in the tests themselves, not
the app:
- Next.js renders its own empty `role="alert"` route announcer, so the tests exclude it
  when looking for the form's alert.
- Port 1 was first used as the "closed" API port. It is on the Fetch standard's list of
  blocked ports, so `fetch()` rejects it before connecting. The app correctly reported
  that as an uncertain outcome, but it did not simulate a stopped API. The suite now
  uses port 8798.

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
and every pull request, plus a smoke test that starts Uvicorn and polls `/health`. A third
job, **E2E**, added in M2.3, installs the API into `services/api/.venv`, runs `npm ci` and
`npx playwright install --with-deps chromium`, then `npm run test:e2e`. It runs alongside
the fast Web and API jobs, which are unchanged. It has not run on GitHub yet: this
branch is not pushed.

**Status:** the first run, for the initial commit `ecbe51b` ([run 47010440570](https://github.com/AmanShrestha-01/The-Anti-Roadmap/actions/runs/47010440570),
2026-12-03 UTC), passed both jobs. Web: `npm ci` (0 vulnerabilities), lint, type-check,
build. API: Ruff lint and format, mypy over 12 files, 8 pytest tests, and the Uvicorn
`/health` smoke test. Every later commit gets its own run; check the Actions tab rather
than assuming a commit passed.

## Running tests

```bash
make check                                  # lint, type checks, unit tests, build
make e2e                                    # Playwright browser tests (builds first)
cd services/api && .venv/bin/pytest -v      # API tests only
cd apps/web && npx playwright test e2e/capacity.spec.ts   # one browser test file (after a build)
```

`make e2e` needs `make install` first: the API's `.venv` and the web `node_modules`.

**Chromium download:**
- `make e2e` runs `npx playwright install chromium` first. That downloads Playwright's
  Chromium headless shell (about 100 MB, into the user's Playwright cache) only if it is
  missing.
- `npm run test:e2e` does not download anything. If Chromium is missing, it fails and
  says to run `npx playwright install`.
- `npm ci` does not download browsers.
- CI runs `npx playwright install --with-deps chromium`, which also installs the system
  libraries.

**Ports:**
- The suite uses 8799 (API), 3799 (web) and 3798 (web with no API).
- It needs 8798 to be closed; the preflight checks this.
- Override them with `E2E_API_PORT`, `E2E_WEB_PORT`, `E2E_WEB_NO_API_PORT` and
  `E2E_CLOSED_PORT`.
- It never reuses a server that is already running on those ports.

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

- **Browser coverage beyond the essentials.** The Playwright suite is deliberately small:
  - Chromium only: no Firefox or WebKit.
  - Not covered: the "Check the saved draft" recovery after a timeout, a real screen
    reader, the pages without JavaScript, and keyboard-only walkthroughs.
  - The earlier manual and builder-run checks above remain the only evidence for those.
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
