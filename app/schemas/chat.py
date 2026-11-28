"""Pydantic v2 schemas for the AI chat endpoint."""

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.task import TaskResponse


class ChatRequest(BaseModel):
    """A message from the user to the task agent."""

    model_config = ConfigDict(str_strip_whitespace=True)

    message: str = Field(
        min_length=1,
        max_length=2000,
        description="What the user wants, in natural language",
        examples=[
            "Cadastre uma tarefa urgente chamada 'Revisar relatório financeiro' "
            "para o departamento Comercial"
        ],
    )


class ChatResponse(BaseModel):
    """The agent's answer and the task it created, if any."""

    reply: str = Field(description="The agent's text answer")
    created_task: TaskResponse | None = Field(
        default=None,
        description="Task created by the agent in this message (used by the "
        "frontend to refresh the task list)",
    )
