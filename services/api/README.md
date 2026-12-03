# services/api

FastAPI service for The Anti-Roadmap: `/health` plus strategic-context intake and
confirmation (M2.1) and a deterministic capacity assessment (M2.2). No AI, database,
uploads or recommendations exist yet; contexts are held in memory.

See the [root README](../../README.md) for setup and test commands and
[docs/ARCHITECTURE.md](../../docs/ARCHITECTURE.md) for the planned layering.

```
src/anti_roadmap_api/
  main.py          application factory (create_app): wires storage, clock, error handlers
  api/             HTTP routers, dependencies and the error envelope
  core/config.py   typed settings from API_* environment variables
  schemas/         Pydantic request/response contracts
  domain/          strategic context rules and lifecycle; storage port (pure Python)
  infrastructure/  in-memory strategic context store
tests/             pytest suite

Endpoints: GET /health · POST /strategic-contexts · GET|PUT /strategic-contexts/{id}
· POST /strategic-contexts/{id}/confirmation · POST
/strategic-contexts/{id}/capacity-assessments (M2.2, stateless). Full contract at /docs outside production.
```
