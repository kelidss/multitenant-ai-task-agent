"""Domain errors raised by services and converted to HTTP responses in main.py.

Services stay independent from HTTP: they raise these errors and the
exception handlers registered on the app decide the status code.
"""


class NotFoundError(Exception):
    """A resource does not exist or does not belong to the current user."""

    detail = "Resource not found"


class TaskNotFoundError(NotFoundError):
    """The task does not exist or is owned by another user."""

    detail = "Task not found"


class AIServiceError(Exception):
    """The AI provider could not produce an answer (base class).

    Used directly for "provider unavailable" (rate limit, auth, connection,
    server error, misconfiguration) -> HTTP 503.
    """

    detail = "AI service is unavailable. Please try again later."


class AIServiceTimeoutError(AIServiceError):
    """The AI provider took too long to answer -> HTTP 504."""

    detail = "AI service timed out. Please try again."


class AIInvalidResponseError(AIServiceError):
    """The model answered, but not in a usable way (invalid output, too many
    retries, usage limit exceeded) -> HTTP 502."""

    detail = "AI service returned an invalid response. Please try again."
