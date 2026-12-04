# Architecture decision log

Short records of significant decisions: context, decision, trade-offs. Newest last.
Status values: Accepted, Superseded, Proposed.

---

## ADR-001: Modular monolith, not agent microservices

- **Status:** Accepted (Milestone 1)
- **Context:** The product will use several AI "roles" (clarifier, reviewer). It is
  tempting to deploy each as a separate agent service.
- **Decision:** One FastAPI service with internal layers (`api`, `schemas`, `domain`,
  `orchestration`, `infrastructure`). Multi-step AI behaviour will be a LangGraph graph
  inside the process.
- **Trade-offs:** Simpler deploys, local debugging, transactions and testing. Gives up
  independent scaling per agent, which a hackathon-scale product does not need.
  Boundaries are enforced by code review and imports, not network separation.

## ADR-002: Separate Next.js front end and Python API

- **Status:** Accepted
- **Context:** The AI ecosystem we plan to use (LangGraph, Pydantic, document extraction)
  is strongest in Python; the best tooling for a polished responsive UI is in TypeScript.
- **Decision:** `apps/web` (Next.js) for presentation; `services/api` (FastAPI) for all
  business logic and AI orchestration.
- **Trade-offs:** Two toolchains and two CI jobs. In exchange, each side uses mature,
  well-documented tools, and the business rules live in one place.

## ADR-003: Deterministic calculations outside the LLM

- **Status:** Accepted (enforced from Milestone 2)
- **Decision:** Capacity, hours, percentages and any scoring are computed by tested pure
  functions in `domain/`. The model receives these as facts and may only reason about them.
- **Trade-offs:** More code to write, but numbers are reproducible and testable, and
  hallucinated arithmetic cannot reach a founder.

## ADR-004: Mandatory founder approval

- **Status:** Accepted (enforced from Milestone 3)
- **Decision:** AI output is stored only as a *proposal*. A separate, explicit approval
  action records the final decision.
- **Trade-offs:** One extra step per decision. That step is the point of the product: the
  founder owns strategy.

## ADR-005: Application factory and typed settings in the API

- **Status:** Accepted (Milestone 1)
- **Decision:** `create_app(settings)` builds the FastAPI app; `Settings` (pydantic-settings)
  validates `API_*` environment variables. Tests construct apps with explicit settings.
- **Trade-offs:** Slightly more structure than a module-level `app = FastAPI()`, but tests
  avoid global state and invalid configuration fails at startup rather than at runtime.

## ADR-006: Exact dependency pins; latest stable versions at scaffold time

- **Status:** Accepted (Milestone 1)
- **Decision:** Python dependencies pinned with `==` in `pyproject.toml`; npm versions locked
  by `package-lock.json`. Scaffolded with Next.js 16.5.0, React 19.3.1, FastAPI 0.165.0,
  Pydantic 2.14.4.
- **Trade-offs:** Reproducible CI. Upgrades become deliberate (manual or via a future
  Dependabot config) rather than automatic.

## ADR-007: `httpx2` for the FastAPI test client

- **Status:** Accepted (Milestone 1)
- **Context:** Starlette 1.10 emits a deprecation warning when its `TestClient` runs on
  `httpx` and recommends `httpx2` (maintained under the `pydantic` GitHub organisation).
- **Decision:** Use `httpx2` as the dev dependency and run pytest with warnings as errors,
  so future deprecations fail loudly.
- **Trade-offs:** A newer package name, but it follows the framework's own guidance.

## ADR-008: Static, server-rendered landing page with no simulated AI

- **Status:** Accepted (Milestone 1)
- **Decision:** The landing page is fully static Server Components. It shows the shape of a
  recommendation using the demo inputs, but leaves the verdict and reasoning empty and
  labels the card "Static example". All workflows are labelled "Planned".
- **Trade-offs:** Less flashy than a fake interactive demo. In exchange the page doesn't
  claim features that don't exist yet.

## ADR-009: No web ↔ API integration or CORS in Milestone 1

- **Status:** Accepted (Milestone 1)
- **Decision:** The landing page does not call `/health`, and the API has no CORS policy.
- **Trade-offs:** The two apps are verified separately. This avoids shipping an untested
  cross-origin configuration before there is a real use for it (Milestone 2).

## ADR-010: No arithmetic in the landing-page preview

- **Status:** Accepted (Milestone 1 correction pass)
- **Context:** The static preview card computed a capacity percentage and remaining hours
  in the browser, which conflicts with ADR-003 and the "web is presentation only" rule.
- **Decision:** The demo inputs live in `src/content/landing.ts` as display-only strings
  (`demoScenario`), and the card shows them unchanged. Capacity impact is shown as
  "not calculated" until the API's domain layer computes it.
- **Trade-offs:** The card loses its progress bar. In exchange the front end contains no
  business arithmetic to drift from the future domain code.

## ADR-011: Minimal Next.js configuration

- **Status:** Accepted (Milestone 1 correction pass)
- **Decision:** Removed `cacheComponents` and `partialPrefetching`. The Milestone 1 page is
  fully static with no data fetching, `use cache` or `<Link>` prefetching, so neither
  option had any effect worth carrying. Kept the `turbopack.rules` entry for
  `@tailwindcss/turbopack`, matching the bundled Next.js 16 CSS guide, and dropped the
  redundant `as: "*.css"` that the guide omits.
- **Trade-offs:** Re-enable both options together when the first data-driven route lands.
  The bundled docs say they become defaults in the next major release.

## ADR-012: Keep `@types/node` at `^20` on a Node 26 runtime

- **Status:** Accepted (Milestone 1 correction pass)
- **Context:** `.nvmrc` and CI use Node 26, but `@types/node` resolves to 20.19.x.
  `@types/node` 26.x is available.
- **Decision:** No change. No web source or config file imports a Node API, so the types
  check nothing today. Older types mostly fail safe: a newer API they lack is a type error,
  not a silent runtime bug. `^20` also matches Next.js 16.5's own engine
  floor (`node >= 20.9.0`).
- **Trade-offs:** If server code starts using Node 22+ APIs, raise `@types/node` to match
  `.nvmrc` at that point, in a separate dependency change.

## ADR-013: The web app calls the API from its server, not the browser

- **Status:** Accepted (M2.1). Replaces the roadmap's "CORS for the web origin".
- **Decision:** Intake pages read with Server Components and write with Server Actions;
  both call FastAPI through a `server-only` client. The browser talks only to Next.js.
- **Trade-offs:** No CORS policy to get wrong, the API address stays private, and forms
  keep working through Next.js's built-in action handling. Every request makes one extra
  hop through the Next.js server, and Server Actions are public POST endpoints, so they
  re-validate every argument.

## ADR-014: In-memory storage behind a repository port

- **Status:** Accepted (M2.1). To be replaced by PostgreSQL in Milestone 4.
- **Decision:** `domain/repository.py` defines the storage interface;
  `InMemoryStrategicContextRepository` implements it with a lock, compare-and-set saves
  and a 1,000-entry cap that evicts the oldest entry.
- **Trade-offs:** No database to run during the hackathon. Data is lost on restart and not
  shared between Uvicorn workers; the UI says so. The port means the database swap won't
  touch routes or rules.

## ADR-015: Versioned drafts and explicit, version-bound confirmation

- **Status:** Accepted (M2.1). First implementation of ADR-004 (mandatory approval).
- **Decision:** Every draft has a version. Edits and confirmation must name the version
  the founder was looking at; a mismatch returns 409 and changes nothing. Confirmation
  needs `confirmed: true`, the JSON boolean, and, in the UI, a ticked checkbox that the Server
  Action re-checks. The confirm button is disabled while the editor has unsaved changes,
  so the founder can only confirm the version shown in the summary. Confirmed context is
  final.
- **Trade-offs:** One more field in each request, and a reload when two tabs collide. In
  exchange, nobody confirms a version they did not see.
- **Note:** Pydantic's `Literal[True]` accepts `1` and `1.0` (they equal `True`), and
  Pydantic 2.14 cannot apply `strict=True` to a `Literal`. A `BeforeValidator` checks that
  the value *is* `True`, so only the JSON boolean confirms.

## ADR-016: One error envelope that never echoes input

- **Status:** Accepted (M2.1)
- **Decision:** All error responses use `{"error": {"code", "message", "fields"}}`.
  Validation errors list field paths relative to the details and a short reason, with
  friendlier wording for common cases; submitted values are never included. Keys are
  input too: a path segment is shown only if it looks like a field name (letters, digits,
  underscores, at most 64 characters), otherwise it reads `(unrecognised field)`;
  duplicates are merged, at most 20 problems are listed and messages are capped at 200
  characters.
- **Trade-offs:** Replaces FastAPI's default 422 body, which echoes the input. Founder text
  stays out of error logs, and the web app maps errors to fields with one parser. A
  mistyped key with spaces in it is reported less precisely.

## ADR-017: Goal deadlines are time-zone-free dates, checked against every time zone

- **Status:** Accepted (M2.1 correction)
- **Decision:** `goal_deadline` is a calendar date with no time zone, and the API does not
  ask for the founder's. A deadline is "in the past" only if it is earlier than the
  earliest date in use anywhere (UTC−12:00); the five-year horizon is counted from the
  latest date in use (UTC+14:00). The server clock is the only time source; nothing the
  browser sends affects the rule.
- **Trade-offs:** A founder's own "today" is never refused, wherever they are, without
  trusting a client-supplied time zone. The price is up to 26 hours of tolerance: a date
  that has just ended for the founder is accepted until it has ended everywhere (just
  after midnight in UTC+14, that includes the date two days earlier). The founder sees
  the date in the draft before confirming.

## ADR-018: Say what is known after a failed write; never retry automatically

- **Status:** Accepted (M2.1 correction)
- **Decision:** The web client distinguishes failures that prove nothing was written
  (connection refused, host not found) from ones that leave the outcome unknown (timeout,
  dropped connection, 5xx, unreadable answer). For the latter it says the outcome is
  unknown and offers a read-only check of the draft's current version; it never retries a
  create, save or confirmation on its own. Re-sending a save or confirmation is safe
  because both are bound to a version: if the first attempt went through, the second gets
  a 409 instead of being applied twice.
- **Trade-offs:** No false "not saved" messages, and no idempotency keys yet. A create
  that timed out cannot be checked (there is no id), so the founder is told that submitting
  again at worst leaves an unused draft behind.

## ADR-019: Web unit tests with Node's built-in test runner

- **Status:** Accepted (M2.1 correction)
- **Decision:** Pure web modules (for example `src/lib/strategic-context/outcomes.ts`) are
  tested with `node --test`, which runs TypeScript directly on Node 26. `tsconfig.json`
  sets `allowImportingTsExtensions` (valid with `noEmit`) so tests can import `./x.ts`.
  `npm test` runs in `make check` and CI.
- **Trade-offs:** No new dependency. Only modules without Next.js or React imports can be
  tested this way; components and pages still rely on the browser checks until Playwright
  arrives.

## ADR-020: A stateless, verdict-free capacity assessment in integer minutes

- **Status:** Accepted (M2.2)
- **Context:** Before any model argues about a new commitment, the founder needs hard
  facts: how much of their confirmed weekly capacity is already allocated and what the
  proposal would do to it. Those facts must be exact and repeatable (ADR-003).
- **Decision:**
  - `domain/capacity.py` holds effort as **integer minutes**. The API accepts hours in
    quarter-hour steps (0–168, `multiple_of 0.25`, parsed as `Decimal`) and returns hours
    as numbers that are always multiples of 0.25, which binary floats represent exactly.
    No sum can drift (0.1 + 0.2 style errors are impossible).
  - A planning period is an **ISO week** (`YYYY-Www`, ASCII digits only; numerals from
    other scripts, which Python's `int()` would accept, are refused). Every commitment
    names its week; one planned for a different week than the one assessed is refused
    (422), not silently dropped.
  - Each commitment is either `committed` (existing) or `proposed`. The status is set by
    where it appears in the request, never by the client.
  - Remaining capacity never goes negative: existing work beyond capacity is reported as
    a separate **overage**. A shortfall is split into that overage and the
    **added shortfall** the proposal causes. Pre-existing overload is never attributed
    to the proposal, and the two always add up to the shortfall.
  - **Minimum displacement** (the least existing work that would have to give way) is
    reported only when displacement can make the total fit. If the proposal alone needs
    more than the whole week, it is `null`, and the **unavoidable shortfall**
    (proposal − capacity, exact) is reported with `proposal_exceeds_capacity: true`. No
    output suggests that removing existing work could make such a proposal fit.
  - A missing estimate is not treated as zero. Figures carry a **bound** (`exact`,
    `at_least`, `at_most`) and the result a **completeness** (`complete`, `partial`,
    `insufficient`); with no estimate for the proposal, its figures are `null` and the
    explanation says they cannot be calculated. "At most 0 h" is reported as exact 0 h,
    and "at least 0 h" is worded as unknown, without changing the bound.
  - `POST /strategic-contexts/{id}/capacity-assessments` is **stateless**: it stores and
    changes nothing. It is refused (409) unless the context is confirmed and the request
    names its current version, so every result is traceable to one confirmed baseline.
  - The result separates facts (`figures`), a plain-language `explanation`,
    `assumptions` and `not_assessed`. It carries `recommendation: null`; no DO / DEFER /
    DROP is produced and no commitment is chosen for displacement.
- **Trade-offs:** Founders cannot enter effort finer than 15 minutes. Nothing is
  persisted, so commitments must be re-entered for each check until persistence arrives
  (Milestone 4). Only one proposal is assessed at a time.

## ADR-021: A small Playwright suite against the real services

- **Status:** Proposed (M2.3, awaiting review)
- **Context:** The browser flows had been checked only with throwaway scripts outside
  the repo. M2.3 needs a reproducible suite that runs in CI, while staying small and
  stable.
- **Decision:**
  - `@playwright/test` 1.65.2, pinned exactly because each version is tied to a browser
    build. Chromium only.
  - Tests run against the production build (`next start`) and real Uvicorn, as the
    bundled Next.js testing guide recommends. There are no mocks.
  - Playwright's `webServer` starts three processes on dedicated ports (8799, 3799,
    3798) with `reuseExistingServer: false`, and stops them with SIGTERM. A busy port
    fails the run instead of testing whatever is running there.
  - "API unavailable" is a second `next start` whose `API_BASE_URL` is a closed port.
    Stopping the shared API would interfere with tests running in parallel. The closed
    port must not be on the Fetch standard's blocked list, or `fetch()` rejects it before
    connecting. A global-setup preflight makes one connection attempt and fails the run
    unless that port refuses it.
  - Each test creates its own strategic context through the API, so the tests can run on
    2 workers with no retries. Waiting uses Playwright's auto-waiting assertions, not
    sleeps.
  - Traces, screenshots and videos are off.
  - CI runs the suite as a separate E2E job, so the fast Web and API jobs are unchanged.
- **Trade-offs:**
  - Each E2E run builds the web app and downloads Chromium in CI (about 100 MB), so it is
    slower than the unit jobs.
  - With no traces or screenshots, a CI failure has to be diagnosed from the test output
    and the servers' stderr, which Playwright prints with draft ids shortened.
  - Firefox and WebKit are not covered.

## ADR-022: A scripted, client-only UI prototype at `/demo`

- **Status:** Proposed (UI/UX prototype, awaiting review)
- **Context:** Before building the Milestone 3 AI review, the project owner wants to see
  and click through the founder experience: a dashboard, evaluating an initiative, the
  AI decision review with a challenge, and the decision's outcome, behind a cinematic
  landing page. This must not touch the live intake and capacity flows, call a model,
  or put business arithmetic in the browser.
- **Decision:**
  - A separate `/demo` route group with its own layout and a bright theme (new tokens in
    `globals.css` with names of their own, so the rest of the app is unaffected).
  - Two prepared recommendations exist; `src/lib/demo/simulate.ts` picks the revised one
    only when counterevidence mentions signups and something going wrong. The initiative
    form is validated there too, and fields changed from the sample are named on the
    review, which says the script does not consider them. Every recommendation is
    labelled as sample output, and the demo says no AI model is called. No confidence
    scores, citations or measured impact are shown.
  - One fixed LaunchPad AI scenario (`src/lib/demo/scenario.ts`). Its hours are constants
    copied from what the capacity API returns for the same inputs, and a unit test keeps
    them consistent. Bar widths are layout only.
  - State (the initiative, the challenge, the founder's decision) lives in a React context
    in the `/demo` layout. It survives moving between screens, but not a reload, and is
    never sent or stored, so a sample decision can't become a founder record.
  - Motion for React (`motion`, pinned at 14.14.0) for interface motion, inside
    `MotionConfig reducedMotion="user"`, so transform and layout animations stop when
    the system asks for reduced motion. The few CSS keyframes stop too.
  - The landing centerpiece is CSS 3D transforms animated by Motion, not WebGL. The
    scene is a handful of boxes, so Three.js or React Three Fiber would add weight and a
    canvas needing a fallback without adding meaning. It stays off the app screens. No
    smooth-scroll library (Lenis) either: native scrolling with scroll-linked
    transforms is enough and does not take over the scroll wheel.
- **Trade-offs:**
  - Edited initiative details don't change the scenario; the review says so.
  - The re-evaluation recognises only one case. Any other counterevidence is answered
    with an explicit "unchanged" message.
  - Short staged pauses (reviewers "checking in", a re-check) are timers, skipped under
    reduced motion. They imply nothing about model latency and say they are scripted.
  - CSS 3D depth sorting differs slightly between browsers; the scene is decorative and
    its state is always given in text beside it.
  - Reloading a prototype page resets the demo.
