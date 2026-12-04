"""Which AI model reviews use, so the web app can name it before a review runs."""

from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel, ConfigDict

from anti_roadmap_api.api.dependencies import ServicesDep

router = APIRouter(tags=["ai"])


class AiStatusOut(BaseModel):
    model_config = ConfigDict(frozen=True)

    # False when no API key is set: reviews then answer 503 ai_not_configured.
    configured: bool
    # The model id (for example "gpt-6-luna"), or null when not configured.
    model: str | None
    provider: Literal["OpenAI"] | None


@router.get("/ai/status", response_model=AiStatusOut)
def ai_status(services: ServicesDep) -> AiStatusOut:
    """Never includes the key or anything about it beyond whether one is set."""
    model = services.reasoning_model
    if model is None:
        return AiStatusOut(configured=False, model=None, provider=None)
    return AiStatusOut(configured=True, model=model.name, provider="OpenAI")
