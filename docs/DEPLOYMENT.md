# Deployment

The Anti-Roadmap is **not deployed yet**. This page is the checklist for when the owner
decides to deploy. Nothing here runs automatically.

## Shape

Two services:

| Service | What | Suggested host |
| --- | --- | --- |
| Web | Next.js app in `apps/web` | Vercel (or any Node 22.18+ host; `.nvmrc` pins Node 26) |
| API | FastAPI app in `services/api` | Any container host (Render, Railway, Fly.io) using `services/api/Dockerfile` |

The browser only ever talks to the web app. The web app calls the API **from its server**
using `API_BASE_URL`, so the API needs no CORS setup and the AI key never reaches the
browser.

## API

1. Build from `services/api` with the included `Dockerfile` (Python 3.12, exact pinned
   dependencies, non-root user, `API_ENV=production`, so `/docs` is not served).
2. Set these environment variables in the host's dashboard, never in Git:

   | Variable | Value |
   | --- | --- |
   | `AI_PROVIDER` | `groq` |
   | `AI_MODEL` | `openai/gpt-oss-120b` |
   | `GROQ_API_KEY` | your Groq key (secret) |
   | or `AI_PROVIDER=gemini` + `GEMINI_API_KEY` | your Gemini key (secret); `AI_MODEL` optional |
   | `API_LOG_LEVEL` | `INFO` (optional) |

   Timeouts and token caps are optional; see `.env.example` for the names.
3. Health check path: `GET /health`. AI status: `GET /ai/status` (no secrets in it).
4. **Run exactly one instance with one worker.** Contexts, reviews and decisions live in
   the API process's memory until a database exists (Milestone 4). A restart, a second
   instance or a second worker would lose or split them. The Dockerfile starts one worker.

## Web

1. On Vercel, import the repository and set **Root Directory** to `apps/web`. The build
   command (`npm run build`) and output are detected.
2. Set `API_BASE_URL` to the API's public URL (for example `https://<your-api-host>`).
   It is read on the server only.
3. Deploy. The page header shows "Live AI · GPT-OSS 120B · Groq" when the API has a key,
   and says the AI is off otherwise; everything that does not need AI still works.

## Before going live

- `make check` and `make e2e` pass on the commit being deployed (CI runs both).
- The AI key (Groq or Gemini) is set only in the API host. Revoke and replace any key that has ever been
  pasted into a file, a chat or a log.
- Groq's free tier has per-minute limits. One review or Monday Sort makes five to seven
  model calls; if a limit is hit, the founder sees a clear message and nothing is saved.
- **Request timeouts (ADR-031).** A Monday Sort or review may run up to 240 s
  (`API_REVIEW_DEADLINE_SECONDS`), and the web app waits up to 265 s for it. Some hosts
  cut requests sooner (serverless functions, proxies and load balancers often stop at 30,
  60 or 100 s). Before choosing a host, check that both the web server's call to the API
  and the API's own request limit allow this, or lower the deadline and accept shorter
  reasoning. This is recorded as a constraint; the architecture is unchanged.
- There are no accounts yet: anyone with the link can use the app and your AI quota.
  Keep the link private, or put the web app behind the host's password protection.
