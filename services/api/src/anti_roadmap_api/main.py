"""FastAPI application factory.

Run locally with::

    uvicorn anti_roadmap_api.main:app --reload
"""

from datetime import UTC, datetime
from typing import Literal

from fastapi import FastAPI

from anti_roadmap_api import __version__
from anti_roadmap_api.api.ai_status import router as ai_status_router
from anti_roadmap_api.api.capacity import router as capacity_router
from anti_roadmap_api.api.dependencies import Clock, ReviewLimits, Services
from anti_roadmap_api.api.errors import register_error_handlers
from anti_roadmap_api.api.health import router as health_router
from anti_roadmap_api.api.review import router as review_router
from anti_roadmap_api.api.strategic_context import router as strategic_context_router
from anti_roadmap_api.api.week_plan import router as week_plan_router
from anti_roadmap_api.core.config import Settings, get_settings
from anti_roadmap_api.core.log_redaction import install_access_log_redaction
from anti_roadmap_api.core.logging_setup import configure_logging
from anti_roadmap_api.domain.repository import StrategicContextRepository
from anti_roadmap_api.infrastructure.blob_store import (
    BlobReviewStore,
    BlobStrategicContextRepository,
    VercelBlobClient,
)
from anti_roadmap_api.infrastructure.gemini_model import GeminiStructuredModel
from anti_roadmap_api.infrastructure.groq_model import GroqStructuredModel
from anti_roadmap_api.infrastructure.memory_repository import InMemoryStrategicContextRepository
from anti_roadmap_api.infrastructure.openai_model import OpenAIStructuredModel
from anti_roadmap_api.infrastructure.review_store import InMemoryReviewStore
from anti_roadmap_api.orchestration.llm import StructuredModel
from anti_roadmap_api.orchestration.review.session import ReviewStore

FROM_SETTINGS: Literal["from_settings"] = "from_settings"


def _utc_now() -> datetime:
    return datetime.now(UTC)


def _model_from_settings(settings: Settings) -> StructuredModel | None:
    """The selected provider's model, or None without its key.

    Only the selected provider is built. A missing Groq or Gemini key leaves AI off even
    when another provider's key is set: there is never a silent switch to a paid
    provider (ADR-028).
    """
    api_key = settings.api_key
    if api_key is None:
        return None
    if settings.provider == "gemini":
        # Backups are other Gemini models on the same key, never another provider.
        return GeminiStructuredModel(
            api_key=api_key,
            model=settings.model,
            reasoning_effort=settings.review_reasoning_effort,
            max_output_tokens=settings.review_max_output_tokens,
            max_retries=settings.review_max_retries,
            backup_models=settings.backup_models,
        )
    model_class: type[GroqStructuredModel] | type[OpenAIStructuredModel] = (
        GroqStructuredModel if settings.provider == "groq" else OpenAIStructuredModel
    )
    return model_class(
        api_key=api_key,
        model=settings.model,
        reasoning_effort=settings.review_reasoning_effort,
        max_output_tokens=settings.review_max_output_tokens,
        max_retries=settings.review_max_retries,
    )


def _stores_from_settings(
    settings: Settings,
) -> tuple[StrategicContextRepository, ReviewStore]:
    if settings.storage == "blob":
        client = VercelBlobClient()
        return BlobStrategicContextRepository(client), BlobReviewStore(client)
    return InMemoryStrategicContextRepository(), InMemoryReviewStore()


def create_app(
    settings: Settings | None = None,
    *,
    strategic_contexts: StrategicContextRepository | None = None,
    clock: Clock | None = None,
    reasoning_model: StructuredModel | Literal["from_settings"] | None = FROM_SETTINGS,
    reviews: ReviewStore | None = None,
) -> FastAPI:
    """Build the application.

    Tests pass explicit settings, storage, a fixed clock and a fake model (or ``None``
    for "not configured"); production reads the environment, which also picks the storage
    (process memory, or Vercel Blob on a serverless host).
    """
    resolved = settings or get_settings()
    configure_logging(resolved.log_level)
    docs_url = "/docs" if resolved.docs_enabled else None
    openapi_url = "/openapi.json" if resolved.docs_enabled else None

    app = FastAPI(
        title="The Anti-Roadmap API",
        version=__version__,
        docs_url=docs_url,
        redoc_url=None,
        openapi_url=openapi_url,
    )
    default_contexts, default_reviews = _stores_from_settings(resolved)
    app.state.services = Services(
        strategic_contexts=strategic_contexts or default_contexts,
        reviews=reviews or default_reviews,
        clock=clock or _utc_now,
        reasoning_model=(
            _model_from_settings(resolved) if reasoning_model == FROM_SETTINGS else reasoning_model
        ),
        review_limits=ReviewLimits(
            call_timeout_seconds=resolved.review_call_timeout_seconds,
            deadline_seconds=resolved.review_deadline_seconds,
            model_attempts=resolved.review_max_retries + 1,
        ),
    )
    register_error_handlers(app)
    # Uvicorn configures logging before it imports the app, so the filter added here stays.
    install_access_log_redaction()
    app.include_router(health_router)
    app.include_router(strategic_context_router)
    app.include_router(capacity_router)
    app.include_router(review_router)
    app.include_router(ai_status_router)
    app.include_router(week_plan_router)
    return app


app = create_app()
