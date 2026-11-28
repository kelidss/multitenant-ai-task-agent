"""Pydantic v2 schemas for tasks.

`TaskCreate` is shared by the REST API and the AI agent tool, so data
extracted by the LLM goes through the same validation as an API request.
"""

from datetime import datetime
from enum import StrEnum
from typing import Annotated
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class TaskStatus(StrEnum):
    """Lifecycle of a task."""

    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"


class TaskPriority(StrEnum):
    """How urgent a task is."""

    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"


# Reusable field types: shared by the schemas below and by the AI agent tools,
# so the JSON schema the LLM sees has the same limits as the API.
Title = Annotated[
    str, Field(min_length=3, max_length=200, description="Short task title")
]
Description = Annotated[
    str, Field(max_length=5000, description="Details about what must be done")
]
Department = Annotated[
    str,
    Field(
        min_length=1,
        max_length=100,
        description="Department responsible for the task, e.g. Comercial",
    ),
]


class TaskCreate(BaseModel):
    """Payload to create a task (also used to validate the AI agent tool input)."""

    model_config = ConfigDict(str_strip_whitespace=True)

    title: Title
    description: Description | None = None
    priority: TaskPriority = TaskPriority.MEDIUM
    department: Department

    @field_validator("description")
    @classmethod
    def empty_description_to_none(cls, value: str | None) -> str | None:
        return value or None


class TaskUpdate(BaseModel):
    """Partial update (PATCH): only the fields sent are changed.

    `description` may be set to null to clear it; the other fields may be
    omitted but not set to null.
    """

    model_config = ConfigDict(str_strip_whitespace=True)

    title: Title | None = None
    description: Description | None = None
    status: TaskStatus | None = None
    priority: TaskPriority | None = None
    department: Department | None = None

    @field_validator("title", "status", "priority", "department")
    @classmethod
    def not_null(cls, value: object) -> object:
        if value is None:
            raise ValueError("field cannot be null")
        return value

    @field_validator("description")
    @classmethod
    def empty_description_to_none(cls, value: str | None) -> str | None:
        return value or None


class TaskResponse(BaseModel):
    """A task as returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    description: str | None
    status: TaskStatus
    priority: TaskPriority
    department: str
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    """A page of tasks plus pagination metadata."""

    items: list[TaskResponse]
    total: int = Field(description="Total tasks matching the filters")
    skip: int
    limit: int
