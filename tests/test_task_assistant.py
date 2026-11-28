"""Task assistant (POST /v1/tasks/{id}/assist) tests.

No real LLM is called. `FunctionModel` plays the LLM: it records the
instructions it received (so we can check exactly what context is sent)
and answers with a scripted `TaskAssistance`.
"""

from typing import Any
from uuid import uuid4

import pytest
from httpx import AsyncClient
from pydantic_ai.exceptions import ModelHTTPError, ModelTimeoutError
from pydantic_ai.messages import ModelMessage, ModelResponse, ToolCallPart
from pydantic_ai.models.function import AgentInfo, FunctionModel
from pydantic_ai.models.test import TestModel

from app.agent.task_assistant import task_assistant
from app.models import User

PLAN: dict[str, Any] = {
    "summary": "Revisar os números do relatório do trimestre.",
    "complexity": "medium",
    "estimated_hours": 4,
    "suggested_priority": "high",
    "priority_reason": "Mantém alta: impacta o fechamento.",
    "steps": ["Levantar os dados", "Conferir os totais", "Enviar ao gestor"],
    "risks": ["Dados desatualizados"],
    "clarifying_questions": [],
}


class FakeLLM:
    """Scripted model that records the instructions of every request."""

    def __init__(self, *outputs: dict[str, Any]) -> None:
        self.outputs = list(outputs)
        self.instructions: list[str] = []

    def __call__(self, messages: list[ModelMessage], info: AgentInfo) -> ModelResponse:
        self.instructions.append(info.instructions or "")
        output = self.outputs.pop(0) if len(self.outputs) > 1 else self.outputs[0]
        return ModelResponse(parts=[ToolCallPart(info.output_tools[0].name, output)])

    @property
    def calls(self) -> int:
        return len(self.instructions)


async def _create(
    client: AsyncClient, headers: dict[str, str], **fields: Any
) -> dict[str, Any]:
    payload = {"title": "Revisar relatório", "department": "Financeiro", **fields}
    response = await client.post("/v1/tasks", json=payload, headers=headers)
    assert response.status_code == 201, response.text
    return response.json()


async def _assist(
    client: AsyncClient, headers: dict[str, str], task_id: str, model: Any
) -> Any:
    with task_assistant.override(model=model):
        return await client.post(f"/v1/tasks/{task_id}/assist", headers=headers)


async def test_assist_returns_structured_plan(
    async_client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    task = await _create(async_client, auth_headers, description="Conferir o Q3")

    # TestModel generates an output that matches the TaskAssistance schema
    response = await _assist(async_client, auth_headers, task["id"], TestModel())

    assert response.status_code == 200
    body = response.json()
    assert set(body) == set(PLAN)
    assert body["complexity"] in {"low", "medium", "high"}
    assert body["suggested_priority"] in {"low", "medium", "high", "urgent"}
    assert body["estimated_hours"] > 0
    assert 1 <= len(body["steps"]) <= 7


async def test_assist_other_user_task_returns_404(
    async_client: AsyncClient,
    auth_headers: dict[str, str],
    other_auth_headers: dict[str, str],
) -> None:
    other_task = await _create(async_client, other_auth_headers, description="X")
    llm = FakeLLM(PLAN)

    response = await _assist(
        async_client, auth_headers, other_task["id"], FunctionModel(llm)
    )

    assert response.status_code == 404
    assert llm.calls == 0  # the other user's task never reaches the LLM


async def test_assist_missing_task_returns_404(
    async_client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    response = await _assist(async_client, auth_headers, str(uuid4()), TestModel())

    assert response.status_code == 404


async def test_assist_context_contains_task_data(
    async_client: AsyncClient,
    auth_headers: dict[str, str],
    other_auth_headers: dict[str, str],
    user: User,
) -> None:
    task = await _create(
        async_client,
        auth_headers,
        title="Revisar relatório financeiro",
        description="Conferir os números do Q3",
        priority="high",
    )
    # Related: open, same user, same department (case-insensitive)
    for index in range(6):
        await _create(async_client, auth_headers, title=f"Relacionada {index}")
    await _create(
        async_client, auth_headers, title="Urgente do setor", priority="urgent"
    )
    # Must be left out of the context
    done = await _create(async_client, auth_headers, title="Ja concluida")
    await async_client.patch(
        f"/v1/tasks/{done['id']}", json={"status": "completed"}, headers=auth_headers
    )
    await _create(async_client, auth_headers, title="Outro setor", department="TI")
    await _create(
        async_client,
        auth_headers,
        title="Descricao secreta",
        description="NAO-ENVIAR-DESCRICAO",
    )
    await _create(
        async_client, other_auth_headers, title="Tarefa do Bruno", description="Y"
    )
    llm = FakeLLM(PLAN)

    response = await _assist(async_client, auth_headers, task["id"], FunctionModel(llm))

    assert response.status_code == 200
    context = llm.instructions[0]
    # The task data reaches the LLM, via dynamic instructions
    assert "Revisar relatório financeiro" in context
    assert "Conferir os números do Q3" in context
    assert "Current priority: high" in context
    assert "Department: Financeiro" in context
    # Related tasks: at most 5, most urgent first, title/priority/status only
    related_lines = [line for line in context.splitlines() if line.startswith("- [")]
    assert len(related_lines) == 5
    assert related_lines[0] == "- [urgent | pending] Urgente do setor"
    assert "NAO-ENVIAR-DESCRICAO" not in context
    # Never sent: completed tasks, other departments, other users, personal data
    for forbidden in (
        "Ja concluida",
        "Outro setor",
        "Tarefa do Bruno",
        user.email,
        user.full_name,
        str(user.id),
        task["id"],
        user.hashed_password,
    ):
        assert forbidden not in context


async def test_assist_without_description_asks_questions(
    async_client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    task = await _create(async_client, auth_headers, title="Arrumar o sistema")
    # 1st answer forgets the questions -> output validator asks for a retry
    with_questions = {**PLAN, "clarifying_questions": ["Qual sistema?"]}
    llm = FakeLLM(PLAN, with_questions)

    response = await _assist(async_client, auth_headers, task["id"], FunctionModel(llm))

    assert response.status_code == 200
    assert response.json()["clarifying_questions"] == ["Qual sistema?"]
    assert llm.calls == 2
    assert "Description: (not provided)" in llm.instructions[0]


async def test_assist_without_description_never_answering_questions_fails(
    async_client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    task = await _create(async_client, auth_headers, title="Arrumar o sistema")

    response = await _assist(
        async_client, auth_headers, task["id"], FunctionModel(FakeLLM(PLAN))
    )

    assert response.status_code == 502


@pytest.mark.parametrize(
    ("error", "expected_status"),
    [
        (ModelHTTPError(status_code=503, model_name="fake"), 503),
        (ModelTimeoutError(model_name="fake", message="timeout"), 504),
    ],
    ids=["provider-down", "timeout"],
)
async def test_assist_handles_llm_failure(
    async_client: AsyncClient,
    auth_headers: dict[str, str],
    error: Exception,
    expected_status: int,
) -> None:
    task = await _create(async_client, auth_headers, description="X")

    def failing(messages: list[ModelMessage], info: AgentInfo) -> ModelResponse:
        raise error

    response = await _assist(
        async_client, auth_headers, task["id"], FunctionModel(failing)
    )

    assert response.status_code == expected_status
    assert response.json()["detail"].startswith("AI service")
