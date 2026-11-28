"""Translation of PydanticAI errors into the app's AI errors.

Shared by every service that runs an agent, so the chat and the task
assistant answer the same HTTP status for the same provider failure.
"""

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

from app.core.exceptions import (
    AIInvalidResponseError,
    AIServiceError,
    AIServiceTimeoutError,
)

# Errors an `agent.run(...)` may raise because of the model/provider.
# UserError covers misconfiguration, e.g. a missing API key for LLM_MODEL.
AGENT_ERRORS = (AgentRunError, ModelAPIError, UserError)


def to_domain_error(exc: Exception) -> AIServiceError:
    """Map a PydanticAI error to 504 (timeout), 502 (bad output) or 503."""
    if isinstance(exc, ModelTimeoutError | ModelRequestTimeout | RunTimedOut):
        return AIServiceTimeoutError()
    if isinstance(exc, UnexpectedModelBehavior | UsageLimitExceeded):
        return AIInvalidResponseError()
    # ModelAPIError: HTTP/connection/rate limit/auth errors from the provider.
    return AIServiceError()
