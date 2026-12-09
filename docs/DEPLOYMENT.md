# Deployment

The Anti-Roadmap runs on Vercel as **one project with two services** (ADR-036):

| Service | What | Reachable from |
| --- | --- | --- |
| `web` | Next.js app in `apps/web` | The public internet |
| `api` | FastAPI app in `services/api` (entry `vercel_app.py`) | Only the `web` service, through a private binding |

- **Live:** https://the-anti-roadmap.vercel.app (production, built from `main`).
- **Config:** [`vercel.json`](../vercel.json) at the repository root. Every push to a
  branch gets its own preview deployment; a merge to `main` updates production.
- **Region:** functions run in Paris (`cdg1`), next to the Blob store.

The browser only ever talks to the web app. The web app calls the API from its server
through the binding, which Vercel injects as `API_BASE_URL`. The API has no public route,
so no one can call it directly, and the AI key never reaches the browser.

## Storage

Serverless functions may run several copies of the API at once, so process memory
cannot hold a setup between two clicks. With `API_STORAGE=blob` the API keeps setups and
idea reviews in a **private Vercel Blob store** (`anti-roadmap-store`), as append-only
versions: a change never overwrites a stored object, and a lost race to write the next
version is a conflict, as it is in memory. Monday Sort results are never stored.

Locally, and in a single long-running container, the default `API_STORAGE=memory` keeps
the old behaviour.

## Environment variables (Vercel project settings)

| Variable | Value | Set by |
| --- | --- | --- |
| `API_STORAGE` | `blob` | Project setting |
| `API_ENV` | `production` (turns off `/docs`) | Project setting |
| `BLOB_READ_WRITE_TOKEN` | Blob store credential | Injected by Vercel when the store is connected |
| `API_BASE_URL` | The API's private URL | Injected by the service binding, `web` only |
| `GEMINI_API_KEY` | Your Gemini key (secret) | **You**, in the dashboard: Settings → Environment Variables, type Sensitive, Production and Preview |

Optional: `AI_PROVIDER`, `AI_MODEL`, `AI_BACKUP_MODELS` (Gemini models to ask when the
main one is busy; default `gemini-3.6-flash`, empty turns it off), `API_REVIEW_MAX_RETRIES` and the timeouts in
`.env.example`. Without an AI key the site still works: setup, hand sorting, the
code-checked totals and the demo. The header says the AI is off.

After adding or changing a variable, redeploy (Deployments → the latest → Redeploy) so
the functions pick it up.

## Limits to know

- **Time.** A Monday Sort or idea review may take up to 240 s
  (`API_REVIEW_DEADLINE_SECONDS`); Vercel functions allow 300 s by default, and the web
  app waits up to 265 s.
- **Free-tier quota.** There are no accounts: anyone with the link can use the app and
  your Gemini free-tier quota. When the quota runs out, the founder sees a plain message
  and can still sort by hand. Nothing is billed on a free key.
- **Stored data.** Setups and reviews stay in the Blob store until deleted (Vercel
  dashboard → Storage → `anti-roadmap-store`). Use synthetic data only.

## Other hosts

`services/api/Dockerfile` still builds a single-process API image (Python 3.12, pinned
dependencies, non-root user, `API_ENV=production`) for any container host. Run exactly
one instance with one worker and `API_STORAGE=memory`, or use `API_STORAGE=blob` with
Blob credentials. Point the web app's `API_BASE_URL` at it.

## Before going live

- `make check` and `make e2e` pass on the commit being deployed (CI runs both).
- The AI key is set only in the host's environment, as a Sensitive variable. Revoke and
  replace any key that has ever been pasted into a file, a chat or a log.
