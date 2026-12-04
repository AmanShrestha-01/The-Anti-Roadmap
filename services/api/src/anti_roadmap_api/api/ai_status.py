"""Which AI model reviews use, so the web app can name it before a review runs."""

from fastapi import APIRouter
from pydantic import BaseModel, ConfigDict

from anti_roadmap_api.api.dependencies import ServicesDep
from anti_roadmap_api.orchestration.llm import ProviderName

router = APIRouter(tags=["ai"])


class AiStatusOut(BaseModel):
    model_config = ConfigDict(frozen=True)

    # False when no API key is set: reviews then answer 503 ai_not_configured.
    configured: bool
    # The model id (for example "openai/gpt-oss-120b"), or null when not configured.
    model: str | None
    provider: ProviderName | None


@router.get("/ai/status", response_model=AiStatusOut)
def ai_status(services: ServicesDep) -> AiStatusOut:
    """Never includes the key or anything about it beyond whether one is set."""
    model = services.reasoning_model
    if model is None:
        return AiStatusOut(configured=False, model=None, provider=None)
    return AiStatusOut(configured=True, model=model.name, provider=model.provider)
