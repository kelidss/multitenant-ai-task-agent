"""Data access for the Task model.

Every query is scoped by `user_id`: a task owned by another user is treated
exactly like a task that does not exist.
"""

from collections.abc import Sequence
from typing import Any
from uuid import UUID

from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.task import Task
from app.schemas.task import TaskPriority, TaskStatus


def _filtered_query(
    user_id: UUID,
    status: TaskStatus | None,
    priority: TaskPriority | None,
) -> Select[tuple[Task]]:
    query = select(Task).where(Task.user_id == user_id)
    if status is not None:
        query = query.where(Task.status == status)
    if priority is not None:
        query = query.where(Task.priority == priority)
    return query


async def get_by_id(db: AsyncSession, user_id: UUID, task_id: UUID) -> Task | None:
    """Return the task only if it belongs to `user_id`."""
    result = await db.execute(
        select(Task).where(Task.id == task_id, Task.user_id == user_id)
    )
    return result.scalar_one_or_none()


async def list_by_user(
    db: AsyncSession,
    user_id: UUID,
    status: TaskStatus | None = None,
    priority: TaskPriority | None = None,
    skip: int = 0,
    limit: int = 20,
) -> Sequence[Task]:
    """Return a page of the user's tasks, newest first."""
    query = (
        _filtered_query(user_id, status, priority)
        .order_by(Task.created_at.desc(), Task.id)
        .offset(skip)
        .limit(limit)
    )
    result = await db.execute(query)
    return result.scalars().all()


async def count_by_user(
    db: AsyncSession,
    user_id: UUID,
    status: TaskStatus | None = None,
    priority: TaskPriority | None = None,
) -> int:
    """Return how many of the user's tasks match the filters."""
    subquery = _filtered_query(user_id, status, priority).subquery()
    result = await db.execute(select(func.count()).select_from(subquery))
    return result.scalar_one()


async def create(db: AsyncSession, task: Task) -> Task:
    """Persist a new task and return it with database defaults loaded."""
    db.add(task)
    await db.commit()
    await db.refresh(task)
    return task


async def update(db: AsyncSession, task: Task, data: dict[str, Any]) -> Task:
    """Apply `data` to the task, save it and reload `updated_at`."""
    for field, value in data.items():
        setattr(task, field, value)
    await db.commit()
    await db.refresh(task)
    return task


async def delete(db: AsyncSession, task: Task) -> None:
    """Delete the task."""
    await db.delete(task)
    await db.commit()
