"""Task business logic, shared by the REST endpoints and the AI agent tools.

All functions are scoped by `user_id`, so the API and the agent follow the
same isolation rules.
"""

import logging
from collections.abc import Sequence
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import TaskNotFoundError
from app.models.task import Task
from app.repositories import task_repository
from app.schemas.task import TaskCreate, TaskPriority, TaskStatus, TaskUpdate

logger = logging.getLogger(__name__)


async def create_task(db: AsyncSession, user_id: UUID, data: TaskCreate) -> Task:
    """Create a task owned by `user_id`."""
    task = await task_repository.create(db, Task(**data.model_dump(), user_id=user_id))
    logger.info(
        "task_created",
        extra={
            "task_id": str(task.id),
            "user_id": str(user_id),
            "priority": task.priority.value,
            "department": task.department,
        },
    )
    return task


async def list_tasks(
    db: AsyncSession,
    user_id: UUID,
    status: TaskStatus | None = None,
    priority: TaskPriority | None = None,
    skip: int = 0,
    limit: int = 20,
) -> tuple[Sequence[Task], int]:
    """Return a page of the user's tasks and the total matching the filters."""
    items = await task_repository.list_by_user(
        db, user_id, status=status, priority=priority, skip=skip, limit=limit
    )
    total = await task_repository.count_by_user(
        db, user_id, status=status, priority=priority
    )
    return items, total


async def get_task(db: AsyncSession, user_id: UUID, task_id: UUID) -> Task:
    """Return the user's task.

    Raises:
        TaskNotFoundError: if it does not exist or belongs to another user.
    """
    task = await task_repository.get_by_id(db, user_id, task_id)
    if task is None:
        raise TaskNotFoundError
    return task


async def update_task(
    db: AsyncSession, user_id: UUID, task_id: UUID, data: TaskUpdate
) -> Task:
    """Change only the fields sent in the PATCH body."""
    task = await get_task(db, user_id, task_id)
    changes = data.model_dump(exclude_unset=True)
    if not changes:
        return task

    task = await task_repository.update(db, task, changes)
    logger.info(
        "task_updated",
        extra={
            "task_id": str(task.id),
            "user_id": str(user_id),
            "fields": sorted(changes),
        },
    )
    return task


async def delete_task(db: AsyncSession, user_id: UUID, task_id: UUID) -> None:
    """Delete the user's task."""
    task = await get_task(db, user_id, task_id)
    await task_repository.delete(db, task)
    logger.info(
        "task_deleted", extra={"task_id": str(task_id), "user_id": str(user_id)}
    )
