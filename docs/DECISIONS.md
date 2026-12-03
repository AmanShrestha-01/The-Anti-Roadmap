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
