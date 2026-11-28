"""Task assistant agent: evaluates ONE task and returns a structured plan.

Unlike the chat agent, it has no tools: it only analyzes the context it is
given and answers with a `TaskAssistance` object.

Context handling:
- The static rules are in `TASK_ASSISTANT_PROMPT` (app/agent/prompts.py).
- The task data is injected per run by the `task_context` dynamic
  instructions below, from `AssistantDeps`.
- `AssistantDeps` holds small snapshots with only the fields the model
  needs, built by `app/services/task_assistant_service.py` from tasks that
  were loaded filtered by the current user. No ids, emails, names or
  password hashes ever reach this module.
"""

from dataclasses import dataclass, field
from datetime import date

from pydantic_ai import Agent, ModelRetry, RunContext

from app.agent.prompts import TASK_ASSISTANT_PROMPT
from app.config import settings
from app.schemas.assistance import TaskAssistance


@dataclass(frozen=True)
class TaskSnapshot:
    """The task being evaluated, reduced to what helps the analysis."""

    title: str
    description: str | None
    status: str
    priority: str
    department: str
    days_open: int


@dataclass(frozen=True)
class RelatedTaskSnapshot:
    """Another open task of the same user/department (no description)."""

    title: str
    status: str
    priority: str


@dataclass
class AssistantDeps:
    """Per-run context of the task assistant."""

    task: TaskSnapshot
    related_tasks: list[RelatedTaskSnapshot] = field(default_factory=list)
    today: date = field(default_factory=date.today)


task_assistant = Agent(
    settings.LLM_MODEL,
    deps_type=AssistantDeps,
    output_type=TaskAssistance,
    instructions=TASK_ASSISTANT_PROMPT,
    # Invalid structured output is sent back to the model to fix, up to 2x.
    retries=2,
    model_settings={"timeout": settings.LLM_TIMEOUT_SECONDS},
    defer_model_check=True,
    name="task_assistant",
)


@task_assistant.instructions
def task_context(ctx: RunContext[AssistantDeps]) -> str:
    """Render the run's context as compact text, separate from the fixed prompt."""
    task = ctx.deps.task
    lines = [
        "## Context",
        f"Today: {ctx.deps.today.isoformat()} ({ctx.deps.today:%A})",
        "",
        "### Task to evaluate",
        f"- Title: {task.title}",
        f"- Description: {task.description or '(not provided)'}",
        f"- Status: {task.status}",
        f"- Current priority: {task.priority}",
        f"- Department: {task.department}",
        f"- Open for: {task.days_open} day(s)",
        "",
        "### Other open tasks of this user in the same department",
    ]
    if ctx.deps.related_tasks:
        lines += [
            f"- [{related.priority} | {related.status}] {related.title}"
            for related in ctx.deps.related_tasks
        ]
    else:
        lines.append("(none)")
    return "\n".join(lines)


@task_assistant.output_validator
def require_questions_when_missing_info(
    ctx: RunContext[AssistantDeps], output: TaskAssistance
) -> TaskAssistance:
    """A task without description must come back with clarifying questions."""
    if not ctx.deps.task.description and not output.clarifying_questions:
        raise ModelRetry(
            "The task has no description, so information is missing. "
            "Add clarifying_questions asking the user for the missing details."
        )
    return output
