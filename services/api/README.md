# services/api

FastAPI service for The Anti-Roadmap. **Milestone 1 contains only a `/health`
endpoint.** No AI, database, uploads or decision logic exist yet.

See the [root README](../../README.md) for setup and test commands and
[docs/ARCHITECTURE.md](../../docs/ARCHITECTURE.md) for the planned layering.

```
src/anti_roadmap_api/
  main.py          application factory (create_app)
  api/             HTTP routers
  core/config.py   typed settings from API_* environment variables
  schemas/         Pydantic response contracts
tests/             pytest suite
```
