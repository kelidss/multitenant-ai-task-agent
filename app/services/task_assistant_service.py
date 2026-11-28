"""Builds the task assistant's context and runs the agent.

What is sent to the LLM (and why) is decided here:
- the task itself, loaded filtered by the current user (another user's
  task raises TaskNotFoundError -> 404, so it never reaches the LLM);
- up to RELATED_TASKS_LIMIT other NOT completed tasks of the same user and
  department, with only title/priority/status, so the model can judge the
  priority against the current workload;
- today's date and how many days the task has been open.

Left out on purpose: ids, user name/email, password hash, other users'
data, completed tasks and the descriptions of related tasks.
"""

import logging
import time
from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.agent.task_assistant import (
    AssistantDeps,
    RelatedTaskSnapshot,
    TaskSnapshot,
    task_assistant,
)
from app.repositories import task_repository
from app.schemas.assistance import TaskAssistance
from app.services import task_service
from app.services.ai_errors import AGENT_ERRORS, to_domain_error

logger = logging.getLogger(__name__)

RELATED_TASKS_LIMIT = 5
USER_PROMPT = "Evaluate this task and help me execute it."


async def build_context(
    db: AsyncSession, user_id: UUID, task_id: UUID
) -> AssistantDeps:
    """Load the user's task and related tasks and reduce them to snapshots.

    Raises:
        TaskNotFoundError: if the task does not exist or belongs to another user.
    """
    task = await task_service.get_task(db, user_id, task_id)
    related = await task_repository.list_open_in_department(
        db,
        user_id,
        department=task.department,
        exclude_task_id=task.id,
        limit=RELATED_TASKS_LIMIT,
    )

    now = datetime.now(UTC)
    return AssistantDeps(
        task=TaskSnapshot(
            title=task.title,
            description=task.description,
            status=task.status.value,
            priority=task.priority.value,
            department=task.department,
            days_open=max((now - task.created_at).days, 0),
        ),
        related_tasks=[
            RelatedTaskSnapshot(
                title=other.title,
                status=other.status.value,
                priority=other.priority.value,
            )
            for other in related
        ],
        today=now.date(),
    )


async def assist_task(db: AsyncSession, user_id: UUID, task_id: UUID) -> TaskAssistance:
    """Ask the task assistant to evaluate the user's task.

    Raises:
        TaskNotFoundError: if the task is not the user's (-> 404).
        AIServiceError (or a subclass): if the LLM fails (-> 502/503/504).
    """
    deps = await build_context(db, user_id, task_id)
    log_fields = {
        "agent": "task_assistant",
        "task_id": str(task_id),
        "user_id": str(user_id),
        "related_tasks": len(deps.related_tasks),
        "has_description": deps.task.description is not None,
    }
    started = time.perf_counter()

    try:
        result = await task_assistant.run(USER_PROMPT, deps=deps)
    except AGENT_ERRORS as exc:
        error = to_domain_error(exc)
        # The task content is not logged at INFO/WARNING: it is user data.
        logger.warning(
            "agent_call_failed",
            extra={
                **log_fields,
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
            **log_fields,
            "duration_ms": round((time.perf_counter() - started) * 1000),
            "requests": usage.requests,
            "input_tokens": usage.input_tokens,
            "output_tokens": usage.output_tokens,
            "complexity": result.output.complexity.value,
        },
    )
    return result.output
