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
