"""Task CRUD endpoints and the AI task assistant.

Every route requires a Bearer token and only touches the current user's
tasks. A task owned by someone else answers 404, as if it did not exist.
Business rules live in `app/services/task_service.py`.
"""

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query, Response, status

from app.api.deps import CurrentUser, DbSession
from app.models.task import Task
from app.schemas.assistance import TaskAssistance
from app.schemas.task import (
    TaskCreate,
    TaskListResponse,
    TaskPriority,
    TaskResponse,
    TaskStatus,
    TaskUpdate,
)
from app.services import task_assistant_service, task_service

router = APIRouter()

NOT_FOUND = {404: {"description": "Task not found (or owned by another user)"}}


@router.get("", response_model=TaskListResponse, summary="List my tasks")
async def list_tasks(
    current_user: CurrentUser,
    db: DbSession,
    task_status: Annotated[
        TaskStatus | None, Query(alias="status", description="Filter by status")
    ] = None,
    priority: Annotated[
        TaskPriority | None, Query(description="Filter by priority")
    ] = None,
    skip: Annotated[int, Query(ge=0, description="Items to skip")] = 0,
    limit: Annotated[int, Query(ge=1, le=100, description="Page size")] = 20,
) -> TaskListResponse:
    """Return the current user's tasks, newest first, with optional filters."""
    items, total = await task_service.list_tasks(
        db,
        current_user.id,
        status=task_status,
        priority=priority,
        skip=skip,
        limit=limit,
    )
    return TaskListResponse(
        items=[TaskResponse.model_validate(task) for task in items],
        total=total,
        skip=skip,
        limit=limit,
    )


@router.post(
    "",
    response_model=TaskResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a task",
)
async def create_task(
    data: TaskCreate, current_user: CurrentUser, db: DbSession
) -> Task:
    """Create a task owned by the current user. New tasks start as `pending`."""
    return await task_service.create_task(db, current_user.id, data)


@router.get(
    "/{task_id}", response_model=TaskResponse, summary="Get a task", responses=NOT_FOUND
)
async def get_task(task_id: UUID, current_user: CurrentUser, db: DbSession) -> Task:
    """Return one of the current user's tasks."""
    return await task_service.get_task(db, current_user.id, task_id)


@router.patch(
    "/{task_id}",
    response_model=TaskResponse,
    summary="Partially update a task",
    responses=NOT_FOUND,
)
async def update_task(
    task_id: UUID, data: TaskUpdate, current_user: CurrentUser, db: DbSession
) -> Task:
    """Change only the fields sent in the body (e.g. just `status`).

    Send `"description": null` to clear the description.
    """
    return await task_service.update_task(db, current_user.id, task_id, data)


@router.delete(
    "/{task_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a task",
    responses=NOT_FOUND,
)
async def delete_task(
    task_id: UUID, current_user: CurrentUser, db: DbSession
) -> Response:
    """Delete one of the current user's tasks."""
    await task_service.delete_task(db, current_user.id, task_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/{task_id}/assist",
    response_model=TaskAssistance,
    summary="Ask the AI to evaluate a task and plan its execution",
    responses={
        **NOT_FOUND,
        502: {"description": "The AI model returned an invalid response"},
        503: {"description": "The AI provider is unavailable"},
        504: {"description": "The AI provider timed out"},
    },
)
async def assist_task(
    task_id: UUID, current_user: CurrentUser, db: DbSession
) -> TaskAssistance:
    """The AI reviews one of your tasks and returns a structured plan:
    summary, complexity, effort estimate, suggested priority (with the
    reason), ordered steps, risks and clarifying questions.

    Only this task and up to 5 of your other open tasks in the same
    department (title, priority and status) are sent to the AI.
    """
    return await task_assistant_service.assist_task(db, current_user.id, task_id)
