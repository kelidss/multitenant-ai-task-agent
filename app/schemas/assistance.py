"""Structured output of the task assistant agent.

This is both the agent's `output_type` and the response model of
`POST /v1/tasks/{task_id}/assist`. PydanticAI sends this schema (with the
field descriptions) to the LLM, and rejects/retries any output that does
not satisfy the constraints.
"""

from enum import StrEnum

from pydantic import BaseModel, Field

from app.schemas.task import TaskPriority


class Complexity(StrEnum):
    """How hard the task is to execute."""

    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


class TaskAssistance(BaseModel):
    """The AI's evaluation of a task and a plan to execute it."""

    summary: str = Field(
        min_length=1,
        max_length=600,
        description="What the task is about, in 1-2 sentences",
    )
    complexity: Complexity = Field(
        description="low, medium or high, considering scope and unknowns"
    )
    estimated_hours: float = Field(
        gt=0,
        le=200,
        description="Rough effort estimate in hours for one person",
    )
    suggested_priority: TaskPriority = Field(
        description="Priority you recommend: low, medium, high or urgent"
    )
    priority_reason: str = Field(
        min_length=1,
        max_length=600,
        description="Why the suggested priority makes sense, comparing it with "
        "the current priority and the user's other open tasks",
    )
    steps: list[str] = Field(
        min_length=1,
        max_length=7,
        description="Concrete, actionable steps in execution order",
    )
    risks: list[str] = Field(
        default_factory=list,
        max_length=5,
        description="What could go wrong or needs attention",
    )
    clarifying_questions: list[str] = Field(
        default_factory=list,
        max_length=5,
        description="Questions to ask the user when information is missing; "
        "empty only if the task is clear enough",
    )
