"""Runtime dependencies injected into the chat agent's tools (`ctx.deps`)."""

from dataclasses import dataclass, field
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.task import Task


@dataclass
class AgentDeps:
    """What the tools need at run time, built from the authenticated request.

    `user_id` comes from the JWT, never from the LLM, so a prompt can't make
    the agent act on another user's data.
    """

    db: AsyncSession
    user_id: UUID
    # Filled by `create_task_tool`, so the endpoint can return the new task.
    created_tasks: list[Task] = field(default_factory=list)
