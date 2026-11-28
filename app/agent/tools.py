"""Tools the chat agent can call.

Rules followed by every tool:
- The db session and the user id come from `ctx.deps` (the authenticated
  request), NEVER from arguments filled in by the LLM.
- Arguments are validated with the same Pydantic schemas as the REST API.
- They go through `task_service`, so the agent follows the API's rules.
- They return small, plain results: only what the model needs to answer.

PydanticAI sends each function's docstring and typed parameters to the LLM
as the tool description and JSON schema.
"""

import logging
from typing import Annotated, Any

from pydantic import Field, ValidationError
from pydantic_ai import ModelRetry, RunContext

from app.agent.deps import AgentDeps
from app.schemas.task import (
    Department,
    Description,
    TaskCreate,
    TaskPriority,
    TaskStatus,
    Title,
)
from app.services import task_service

logger = logging.getLogger(__name__)


async def create_task_tool(
    ctx: RunContext[AgentDeps],
    title: Title,
    department: Department,
    priority: TaskPriority = TaskPriority.MEDIUM,
    description: Description | None = None,
) -> dict[str, Any]:
    """Create a new task for the current user.

    Only call this when the user gave at least the title and the department.

    Args:
        title: Task name, in the user's own words.
        department: Department responsible, e.g. "Comercial", "TI".
        priority: low, medium, high or urgent. Use medium if not mentioned.
        description: Extra details the user gave. Omit if none.
    """
    try:
        data = TaskCreate(
            title=title,
            department=department,
            priority=priority,
            description=description,
        )
    except ValidationError as exc:
        # Sent back to the LLM so it can fix the arguments and try again.
        raise ModelRetry(f"Invalid task data: {exc.errors(include_url=False)}") from exc

    task = await task_service.create_task(ctx.deps.db, ctx.deps.user_id, data)
    ctx.deps.created_tasks.append(task)
    logger.info(
        "agent_tool_called",
        extra={"tool": "create_task_tool", "task_id": str(task.id)},
    )
    return {
        "id": str(task.id),
        "title": task.title,
        "priority": task.priority.value,
        "department": task.department,
        "status": task.status.value,
    }


async def list_tasks_tool(
    ctx: RunContext[AgentDeps],
    status: TaskStatus | None = None,
    priority: TaskPriority | None = None,
    limit: Annotated[int, Field(ge=1, le=20)] = 10,
) -> dict[str, Any]:
    """List the current user's tasks, newest first.

    Args:
        status: Only tasks with this status (pending, in_progress, completed).
        priority: Only tasks with this priority (low, medium, high, urgent).
        limit: Maximum number of tasks to return (1-20).
    """
    tasks, total = await task_service.list_tasks(
        ctx.deps.db, ctx.deps.user_id, status=status, priority=priority, limit=limit
    )
    logger.info(
        "agent_tool_called",
        extra={"tool": "list_tasks_tool", "returned": len(tasks), "total": total},
    )
    # Descriptions and ids are left out: the model only needs these fields to
    # answer, and sending less means fewer tokens and less exposed data.
    return {
        "total": total,
        "tasks": [
            {
                "title": task.title,
                "status": task.status.value,
                "priority": task.priority.value,
                "department": task.department,
            }
            for task in tasks
        ],
    }
