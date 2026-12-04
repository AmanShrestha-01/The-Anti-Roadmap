# Production image for the API. Build from services/api:  docker build -t anti-roadmap-api .
# Configuration (AI_PROVIDER, AI_MODEL, GROQ_API_KEY, ...) comes from the host's
# environment at run time; no key is ever baked into the image.
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    API_ENV=production

WORKDIR /app
COPY pyproject.toml README.md ./
COPY src ./src
RUN pip install --upgrade pip && pip install .

RUN useradd --create-home appuser
USER appuser

EXPOSE 8000
# Hosts such as Render, Railway or Fly set PORT. One worker on purpose: contexts and
# reviews live in this process's memory until a database exists (see docs/DEPLOYMENT.md).
CMD ["sh", "-c", "uvicorn anti_roadmap_api.main:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1"]
