"""Chat agent: understands natural language and acts through tools.

Invoked by `app/services/chat_service.py`:

    result = await agent.run(message, deps=AgentDeps(db=db, user_id=user.id))
    result.output  # the agent's text answer
"""

from pydantic_ai import Agent

from app.agent.deps import AgentDeps
from app.agent.prompts import SYSTEM_PROMPT
from app.agent.tools import create_task_tool, list_tasks_tool
from app.config import settings

agent = Agent(
    settings.LLM_MODEL,
    deps_type=AgentDeps,
    instructions=SYSTEM_PROMPT,
    tools=[create_task_tool, list_tasks_tool],
    # How many times the model may retry after a tool asks it to (ModelRetry).
    retries=2,
    # A slow provider becomes a controlled 504 instead of a hanging request.
    model_settings={"timeout": settings.LLM_TIMEOUT_SECONDS},
    # Resolve the model (and its API key) on the first run instead of at
    # import time, so a missing key becomes a controlled 503, not a crash.
    defer_model_check=True,
    name="task_chat_agent",
)
