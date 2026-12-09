<div align="center">

# The Anti&#8209;~~Roadmap~~

**Every great company said no to almost everything.**
An AI team that helps first-time founders decide what to **DO**, **DEFER** or **DROP**, so their week fits the hours they actually have.

[![CI](https://github.com/AmanShrestha-01/The-Anti-Roadmap/actions/workflows/ci.yml/badge.svg)](https://github.com/AmanShrestha-01/The-Anti-Roadmap/actions/workflows/ci.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs)
![FastAPI](https://img.shields.io/badge/FastAPI-0.165-009688?logo=fastapi&logoColor=white)
![LangGraph](https://img.shields.io/badge/LangGraph-1.2-1c3c3c)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Python 3.12](https://img.shields.io/badge/Python-3.12-3776ab?logo=python&logoColor=white)

Built for the **HETIC AI Agents for Founders Challenge 2026**.

![The Anti-Roadmap home page: "Every great company said no to almost everything", on black, beside a 3D week box made of points that dissolves into a white dot matrix](docs/images/hero.png)

</div>

## The problem

Early-stage founders have more good ideas than hours. A customer asks for an integration,
an investor suggests a pivot, the backend "needs" a rewrite. Each yes feels productive,
but the cost of a yes is whatever it pushes out, and nobody writes that down. First-time
founders often have no cofounder or advisor to push back, so the roadmap keeps growing
and the one goal that matters slips.

## What The Anti-Roadmap does

It's a skeptical, constructive cofounder you can open on a Monday morning.

1. **Set up your company in four connected steps.** The company, the one result it needs
   next and where it is today, this week (focused hours, what is already booked, hard
   deadlines), then what you keep putting off. Each question is built from your last
   answer ("Getting from 6 paying walkers to 20 takes time. How much of this week can you
   really give it?") and says why it is asked.
2. **Pour in everything (the Monday Sort).** List every task competing for your week.
   A 3D box fills up with your hours and turns red when you're over. The AI can guess
   missing hours. Then the four AI agents sort it into *This week*, *Later* or *Drop*:
   Ravenclaw reads the load, Slytherin links each task to your goal, Gryffindor argues
   for doing less, and Hufflepuff checks the answer. You see what each one wrote, then
   move things until the week fits. Letting things go is the point. Add a note in your
   own words or pin a task as a must-do: the agents weigh what you tell them before the
   hours, Ravenclaw asks when a task is too vague to judge, and code keeps your pins in
   This week.
3. **Check a new idea before you say yes.** Four AI agents review it against your goal
   and your week and come back with **DO**, **DEFER** or **DROP**. You get the evidence,
   what it would cost you, the strongest case against it, and what would change the answer.
4. **Push back.** Disagree and give your reasons. The agents weigh your points and
   reconsider, then say what changed and what didn't. Disagreeing on its own doesn't
   change the answer; new evidence can.
5. **You decide.** Accept the proposal or choose for yourself. Nothing is final until
   you say so.

## Meet your AI agents

![Four AI agent cards: Ravenclaw the analyst, Slytherin the strategist, Gryffindor the skeptic and Hufflepuff the verifier](docs/images/agents.png)

| Agent | Role | What they do |
| --- | --- | --- |
| **Ravenclaw** | Analyst | Reads each task the way you meant it, then checks the hours: does it fit, and what does it push out? |
| **Slytherin** | Strategist | Checks your goal: does this move the one thing that matters right now? |
| **Gryffindor** | Skeptic | Argues the other side, so you hear the best case against before you commit. |
| **Hufflepuff** | Verifier | Checks the facts: does the answer match the evidence and the numbers? |

All four are roles played by one language model, orchestrated with LangGraph. The UI
always labels them as AI agents. Each one follows its own rule file,
[`orchestration/agents/<agent>/structure.md`](services/api/src/anti_roadmap_api/orchestration/agents/README.md):
its place in the team, how it reasons, what it must never do and what it writes. The
prompts are built from those files, so the rules you read are the rules the agent gets.

## Why it's different

- **The AI never does the maths.** Hours, capacity, totals and overload come from plain,
  tested code. The model can explain and argue, but any number shown as fact is
  calculated, and code checks the AI's answer against those numbers before you see it.
- **You always decide.** Every AI answer is a proposal. Nothing becomes a decision
  without an explicit action from the founder.
- **It argues back, and it can't be talked round by pressure.** You can challenge a
  verdict up to twice per review. The agents separate what you showed from what you
  only asserted.
- **It's honest about uncertainty.** AI-guessed hours are shown as ranges and labelled.
  You confirm each guess before any total uses it.
- **Your priorities, not the hours.** A big task is not an important one. Your notes,
  your must-do pins and your setup answers come first, and the gym or a promise to a
  friend is never dropped just because it doesn't move the company's goal.
- **It runs on free models.** A Gemini key alone selects Gemini's free tier. See
  [Responsible AI](docs/RESPONSIBLE_AI.md) for checkpoints, privacy and limits.
- **It's careful with your data.** The API key stays on the server and the browser never
  sees it. Logs record calls, tokens and timings, never prompts, founder text or keys.
  Model output is validated against strict schemas and never rendered as raw HTML.

## A look inside

| Setup: each answer sets up the next question | Monday Sort: see the overload |
| --- | --- |
| ![Setup step 3 of 4, "Your week", opening with "Getting from 6 paying walkers to 20 paying walkers takes time", beside the thread of earlier answers](docs/images/setup.png) | ![Monday Sort for the sample company Pawtrail: six tasks, one with the founder's note and a must-do pin, totalling 19 hours against a 15-hour week, shown as an overflowing 3D box you can drag to turn](docs/images/monday-sort.png) |

![A sorted week for the sample company Pawtrail: the bottleneck, what the week is for, and the numbered steps the four agents took, beside the 3D week box at 10 of 15 hours with two tasks moved to Later](docs/images/sorted.png)

## How the AI review works

The review is a LangGraph state machine. Deterministic code runs first and last; the
model's steps sit in between.

```mermaid
flowchart LR
    A[Capacity check<br/><i>code</i>] --> B[Ravenclaw<br/>analyst]
    B --> C[Slytherin<br/>strategist]
    C --> D[Gryffindor<br/>skeptic]
    D --> E[Team answer]
    E --> F[Hufflepuff<br/>verifier]
    F --> G{Code validation}
    G -- problems found --> E
    G -- passes --> H[DO / DEFER / DROP<br/>proposal]
    H --> I((Founder<br/>decides))
```

- **The Monday Sort** runs the same team as its own graph: Ravenclaw (Analyst), Slytherin
  (Strategist), Gryffindor (Skeptic), a team answer, Hufflepuff (Verifier), then code
  checks that every task is placed once and This week fits your hours.
- **Capacity check:** the capacity engine works out the hours before any model call.
- **Code validation:** checks the verdict against the numbers and Hufflepuff's findings. If
  something is off, the answer goes back for one revision.
- **Push back:** a challenge runs its own short graph: Ravenclaw weighs your points, Slytherin
  reconsiders, Hufflepuff checks, and code validates again.
- **Structured output:** every model call returns JSON validated by Pydantic. Invalid
  output is retried or rejected, never shown as-is.

## Tech stack

| Layer | Technology |
| --- | --- |
| **Frontend** | Next.js 16 (App Router, Server Components, Server Actions), React 19, TypeScript (strict), Tailwind CSS v4 |
| **Motion and visuals** | Motion (Framer Motion) and React `<ViewTransition>` for transitions; one raw WebGL 2 point-cloud scene shared by every page (hardware WebGL only, adaptive quality); GPU ray-marched dot fields; a draggable CSS 3D week box; 3D tilt cards |
| **Backend** | FastAPI, Pydantic v2, pydantic-settings, Uvicorn (Python 3.12) |
| **AI orchestration** | LangGraph state machines behind a provider-independent `StructuredModel` interface. Gemini (`gemini-3.5-flash-lite`, a week sorted in about 25 s), Groq (`openai/gpt-oss-120b`) or OpenAI, chosen by environment variables, with no automatic fallback between them |
| **Domain logic** | Pure Python: capacity engine, review rules, decision rules, week plans (no I/O, fully unit-tested) |
| **Testing** | pytest (547 tests, with fake models), `node --test` (118 web unit tests), Playwright (27 browser tests against the real API and web app); `npm audit` and `pip-audit` in CI |
| **Quality** | mypy `--strict`, Ruff (lint and format), ESLint, TypeScript strict mode |
| **CI** | GitHub Actions: Web, API and end-to-end jobs on every push and pull request |

### Architecture

A modular monolith with clear layers. Dependencies point inward:

```
apps/web                    Presentation only: pages, components, no business rules
services/api
  api/                      HTTP routing and request/response mapping (thin)
  schemas/                  Pydantic contracts at the boundary
  orchestration/            LangGraph workflows; calls the domain and never does maths
    agents/                 One rule file per agent (structure.md); the prompts are built from them
  domain/                   Business logic and calculations: pure, deterministic, tested
  infrastructure/           Storage (in memory today) and model clients, injected
docs/                       Product, architecture, roadmap, 33 decision records, testing
```

## Status

Built and working:

- Week-first setup in four connected steps: company, goal, this week (focused hours, what is booked, deadlines) and what you keep putting off. Each question builds on the last answer and says why it is asked
- Monday Sort
- Four-agent AI review, each agent following its own rule file
- A choice of AI provider: Gemini, Groq or OpenAI
- Founder challenge with reconsideration
- Founder final decision
- AI run metrics

Not built yet:

- **Accounts and login.** There are none yet: a setup's private link is its only key.
- **A real database.** Locally everything is kept in the API's memory; the deployed app
  keeps setups and reviews in a private Vercel Blob store (ADR-036).
- **Document uploads.** Planned.

**Live:** https://the-anti-roadmap.vercel.app, deployed on Vercel as one project (public
web app, private API); see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

See [docs/ROADMAP.md](docs/ROADMAP.md) for the full built-vs-planned list.

## Run it locally

**You need:** Node.js 26 (see `.nvmrc`; 22.18+ works), npm 11+, Python 3.12 or 3.13, and
optionally `make`.

```bash
git clone https://github.com/AmanShrestha-01/The-Anti-Roadmap.git
cd The-Anti-Roadmap
cp .env.example .env     # then add your own Gemini key (see below)
make install             # installs the web app and the API
make dev-api             # http://localhost:8000
make dev-web             # http://localhost:3000 (in a second terminal)
```

<details>
<summary>Without <code>make</code></summary>

```bash
# Web
cd apps/web && npm ci && npm run dev

# API
cd services/api
python3.12 -m venv .venv
.venv/bin/pip install --upgrade pip
.venv/bin/pip install -e ".[dev]"
.venv/bin/uvicorn anti_roadmap_api.main:app --reload
```

The API reads `API_*`, `AI_PROVIDER`, `AI_MODEL`, `AI_BACKUP_MODELS`, `GROQ_API_KEY`, `GEMINI_API_KEY` and
`OPENAI_API_KEY`
from the process environment; `make dev-api`
exports the root `.env` for you. The web app reads `API_BASE_URL` (default
`http://127.0.0.1:8000`) on the server only.
</details>

**Turning on the AI.** The setup, the Monday Sort totals and the capacity check work
without a key. For the AI features we recommend Gemini, which has a free tier:

1. Create a key at https://aistudio.google.com/apikey.
2. In the root `.env` (git-ignored), set `AI_PROVIDER=gemini` and `GEMINI_API_KEY`. The
   default model is `gemini-3.5-flash-lite`, which sorts a week in about 25 seconds;
   choose another with `AI_MODEL`. When Gemini says that model is busy, the call moves
   to `gemini-3.6-flash` on the same key (`AI_BACKUP_MODELS`, comma-separated; set it
   empty to turn this off). See `.env.example` for timeouts and token caps.
3. Restart `make dev-api`. One review or Monday Sort makes five to seven model calls, and
   one challenge makes three to five. If a free-tier limit is hit, the app says so and
   nothing is saved.

Groq (`AI_PROVIDER=groq`, `GROQ_API_KEY`, model `openai/gpt-oss-120b`) also works, but
its free tier allows too few tokens per minute for a full Monday Sort; use a paid Groq
plan. OpenAI (`AI_PROVIDER=openai`, `OPENAI_API_KEY`) is billed by OpenAI, separately
from ChatGPT or Claude subscriptions. Only the selected provider is ever called: if its
key is missing or it fails, the app never switches to another one.
Without a key, the app says the AI is switched off and everything else still works.
Interactive API docs are at http://localhost:8000/docs (not served when
`API_ENV=production`).

## Tests and checks

```bash
make check   # web: lint, type-check, unit tests, build · API: Ruff, format, mypy, pytest
make e2e     # Playwright browser tests (starts and stops the API and web app)
```

Automated tests never call a paid API: they use a fake model. See
[docs/TESTING.md](docs/TESTING.md) for what is covered.

## Documentation

- [Product](docs/PRODUCT.md): the problem, users, workflows and outputs
- [Architecture](docs/ARCHITECTURE.md): layers, data flow and security posture
- [Roadmap](docs/ROADMAP.md): milestones, built vs planned, known risks
- [Decisions](docs/DECISIONS.md): architecture decision records
- [Testing](docs/TESTING.md): strategy and commands
- [Deployment](docs/DEPLOYMENT.md): the Vercel deployment, its settings and limits
- [Responsible AI](docs/RESPONSIBLE_AI.md): human checkpoints, data, limits and the use of AI in building it
- [Hackathon](docs/HACKATHON.md): how it meets the challenge rules, and the demo script
- [Learning notes](docs/LEARNING_NOTES.md): concepts explained for reviewers and learners
- [CLAUDE.md](CLAUDE.md): engineering standards for contributors and coding agents

## Security

Never commit `.env` files, API keys or real founder data. `.gitignore` excludes them, and
`.env.example` holds placeholders only. Known limitations are listed in
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#security-posture).
