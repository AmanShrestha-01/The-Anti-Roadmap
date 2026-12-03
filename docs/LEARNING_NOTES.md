# Learning notes

Plain-language explanations of the concepts used in this repository, for reviewers and
for anyone learning the stack. Entries are added as each milestone introduces something.

## Milestone 1

### Monorepo with two apps

One Git repository holds both the web front end (`apps/web`) and the API (`services/api`).
They use different languages and package managers but share docs, CI and history, so a
change that touches both can be reviewed together.

### Next.js App Router and Server Components

Files in `src/app/` define routes: `page.tsx` is the page at `/`, and `layout.tsx` wraps
every page. Components are **Server Components** by default: they render to HTML on the
server (here, once at build time), and the browser receives HTML rather than the
component code. Only components marked `"use client"` ship JavaScript for interactivity.
The landing page needs none.

### Static prerendering

`npm run build` showed `○ /  (Static)`: the page was rendered to HTML once, at build time.
It's fast and cheap to serve, and nothing runs per request.

### Tailwind CSS v4 design tokens

Colours and fonts are declared once in `globals.css` inside `@theme { ... }`. Tailwind
turns each `--color-*` token into utilities like `bg-paper` or `text-do`, so the palette
lives in one place.

### FastAPI and Pydantic

FastAPI maps Python functions to HTTP routes. Declaring `response_model=HealthResponse`
means the response is validated and documented automatically from a **Pydantic** model, a
class whose fields have types that are checked at runtime. In later milestones the same
mechanism will validate AI output before it is trusted.

### Application factory

`create_app(settings)` builds a fresh app instead of using one global object. Tests can
create an app in "production" mode and an app in "development" mode side by side, which is
how `test_config.py` verifies that API docs are hidden in production.

### Settings from environment variables

`pydantic-settings` reads `API_ENV` from the environment and checks it against an allowed
list. A typo such as `API_ENV=prodution` stops the app at startup instead of silently
running with the wrong behaviour. Secrets will be handled the same way and never written
into code.

### Static analysis

- **ESLint / Ruff** catch bugs and style issues without running code. Ruff's `S` rules
  come from Bandit, a Python security linter.
- **TypeScript / mypy** check types. `mypy --strict` requires every function to be fully
  typed.

### Continuous integration

GitHub Actions runs the same checks on a clean machine for every push to `main` and every
pull request, so "works on my machine" problems surface early. The first run, for the
initial commit, passed. The workflow has read-only permissions.

## Milestone 2.1 concepts

### Server Actions

A Server Action is a function marked `"use server"` that a form can submit to. Next.js
turns it into a POST endpoint on the web server. The founder intake uses them so the
browser never needs to know where the API is. Because anyone can POST to them, each
action re-checks its inputs, just like an API route would.

### Optimistic concurrency (versions)

Each draft carries a version number. To change or confirm it, you send the version you
were looking at. If someone changed it in the meantime, the versions don't match and the
API answers 409 instead of silently overwriting. This is how the product makes sure a
founder confirms exactly what they reviewed.

### Ports and adapters

The domain code depends on a small interface (`StrategicContextRepository`), not on a
particular database. Today an in-memory adapter implements it; a PostgreSQL adapter can
replace it later without touching the rules or the routes.

## Coming next (concepts to explain when introduced)

- Deterministic domain logic vs LLM reasoning.
- LangGraph state graphs and human-in-the-loop approval.
- Structured output validation and prompt-injection defences.
- Database migrations and repositories.
