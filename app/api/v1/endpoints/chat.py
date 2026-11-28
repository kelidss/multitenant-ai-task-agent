"""AI chat endpoint: talk to the task agent in natural language."""

from fastapi import APIRouter

from app.api.deps import CurrentUser, DbSession
from app.schemas.chat import ChatRequest, ChatResponse
from app.services import chat_service

router = APIRouter()


@router.post(
    "",
    response_model=ChatResponse,
    summary="Chat with the task agent",
    responses={
        401: {"description": "Missing, invalid or expired token"},
        502: {"description": "The AI model returned an invalid response"},
        503: {"description": "The AI provider is unavailable"},
        504: {"description": "The AI provider timed out"},
    },
)
async def chat(
    data: ChatRequest, current_user: CurrentUser, db: DbSession
) -> ChatResponse:
    """Send a message to the AI agent, which can create and list your tasks.

    Example: *"Cadastre uma tarefa urgente chamada 'Revisar relatório
    financeiro' para o departamento Comercial"* creates a task with
    `priority=urgent` and `department=Comercial` for the logged-in user and
    returns it in `created_task`.
    """
    return await chat_service.chat(db, current_user.id, data.message)
