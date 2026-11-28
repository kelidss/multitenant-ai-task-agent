"""Runs the chat agent for the current user and handles LLM failures."""

import logging
import time
from uuid import UUID

from pydantic_ai.exceptions import (
    AgentRunError,
    ModelAPIError,
    ModelRequestTimeout,
    ModelTimeoutError,
    RunTimedOut,
    UnexpectedModelBehavior,
    UsageLimitExceeded,
    UserError,
)
from pydantic_ai.usage import UsageLimits
from sqlalchemy.ext.asyncio import AsyncSession

from app.agent.agent import agent
from app.agent.deps import AgentDeps
from app.core.exceptions import (
    AIInvalidResponseError,
    AIServiceError,
    AIServiceTimeoutError,
)
from app.schemas.chat import ChatResponse
from app.schemas.task import TaskResponse

logger = logging.getLogger(__name__)

# Guards against a model stuck in a tool-calling loop (and against cost).
USAGE_LIMITS = UsageLimits(request_limit=6, tool_calls_limit=5)


def _to_domain_error(exc: Exception) -> AIServiceError:
    """Translate PydanticAI errors into the app's AI errors (504/502/503)."""
    if isinstance(exc, ModelTimeoutError | ModelRequestTimeout | RunTimedOut):
        return AIServiceTimeoutError()
    if isinstance(exc, UnexpectedModelBehavior | UsageLimitExceeded):
        return AIInvalidResponseError()
    # ModelAPIError: HTTP/connection/rate limit/auth errors from the provider.
    # UserError: misconfiguration, e.g. a missing API key for LLM_MODEL.
    return AIServiceError()


async def chat(db: AsyncSession, user_id: UUID, message: str) -> ChatResponse:
    """Send the user's message to the agent and return its answer.

    Raises:
        AIServiceError (or a subclass): when the LLM provider fails.
    """
    deps = AgentDeps(db=db, user_id=user_id)
    started = time.perf_counter()

    try:
        result = await agent.run(message, deps=deps, usage_limits=USAGE_LIMITS)
    except (AgentRunError, ModelAPIError, UserError) as exc:
        error = _to_domain_error(exc)
        # The message text is not logged: it may contain personal data.
        logger.warning(
            "agent_call_failed",
            extra={
                "agent": "chat",
                "user_id": str(user_id),
                "duration_ms": round((time.perf_counter() - started) * 1000),
                "error_type": type(exc).__name__,
                "mapped_to": type(error).__name__,
            },
        )
        raise error from exc

    usage = result.usage
    logger.info(
        "agent_call_succeeded",
        extra={
            "agent": "chat",
            "user_id": str(user_id),
            "duration_ms": round((time.perf_counter() - started) * 1000),
            "requests": usage.requests,
            "tool_calls": usage.tool_calls,
            "input_tokens": usage.input_tokens,
            "output_tokens": usage.output_tokens,
            "created_task_ids": [str(task.id) for task in deps.created_tasks],
        },
    )

    created = deps.created_tasks[-1] if deps.created_tasks else None
    return ChatResponse(
        reply=result.output,
        created_task=TaskResponse.model_validate(created) if created else None,
    )
