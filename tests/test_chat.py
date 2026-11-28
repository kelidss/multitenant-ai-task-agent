"""AI chat endpoint tests.

No real LLM is called:
- `TestModel` calls the agent's tools with arguments generated from their
  JSON schema (generic "does the wiring work" tests).
- `FunctionModel` scripts exactly what the "LLM" answers, to test the
  expected scenario, the retry path and provider failures.
"""

import json
from typing import Any

import pytest
from httpx import AsyncClient
from pydantic_ai.exceptions import (
    ModelAPIError,
    ModelHTTPError,
    ModelTimeoutError,
    UnexpectedModelBehavior,
)
from pydantic_ai.messages import (
    ModelMessage,
    ModelRequest,
    ModelResponse,
    TextPart,
    ToolCallPart,
    ToolReturnPart,
)
from pydantic_ai.models.function import AgentInfo, FunctionModel
from pydantic_ai.models.test import TestModel

from app.agent.agent import agent

EXPECTED_MESSAGE = (
    "Cadastre uma tarefa urgente chamada 'Revisar relatório financeiro' "
    "para o departamento Comercial"
)


def _tool_returns(messages: list[ModelMessage]) -> list[ToolReturnPart]:
    return [
        part
        for message in messages
        if isinstance(message, ModelRequest)
        for part in message.parts
        if isinstance(part, ToolReturnPart)
    ]


def _script(*tool_calls: tuple[str, dict[str, Any]]) -> FunctionModel:
    """Fake LLM: makes the given tool calls in order, then answers with text."""
    pending = list(tool_calls)

    def respond(messages: list[ModelMessage], info: AgentInfo) -> ModelResponse:
        if pending:
            name, args = pending.pop(0)
            return ModelResponse(parts=[ToolCallPart(name, args)])
        return ModelResponse(parts=[TextPart("Pronto!")])

    return FunctionModel(respond)


async def _list(client: AsyncClient, headers: dict[str, str]) -> list[dict]:
    response = await client.get("/v1/tasks", headers=headers)
    return response.json()["items"]


async def test_chat_requires_auth(async_client: AsyncClient) -> None:
    response = await async_client.post("/v1/chat", json={"message": "Oi"})

    assert response.status_code == 401


async def test_chat_rejects_empty_message(
    async_client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    response = await async_client.post(
        "/v1/chat", json={"message": "   "}, headers=auth_headers
    )

    assert response.status_code == 422


async def test_chat_creates_task(
    async_client: AsyncClient,
    auth_headers: dict[str, str],
    other_auth_headers: dict[str, str],
) -> None:
    with agent.override(model=TestModel(call_tools=["create_task_tool"])):
        response = await async_client.post(
            "/v1/chat", json={"message": "Crie uma tarefa"}, headers=auth_headers
        )

    assert response.status_code == 200
    body = response.json()
    assert body["reply"]
    assert body["created_task"] is not None

    tasks = await _list(async_client, auth_headers)
    assert [task["id"] for task in tasks] == [body["created_task"]["id"]]
    # The task belongs to the CURRENT user only
    assert await _list(async_client, other_auth_headers) == []


async def test_chat_expected_scenario(
    async_client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    model = _script(
        (
            "create_task_tool",
            {
                "title": "Revisar relatório financeiro",
                "priority": "urgent",
                "department": "Comercial",
            },
        )
    )

    with agent.override(model=model):
        response = await async_client.post(
            "/v1/chat", json={"message": EXPECTED_MESSAGE}, headers=auth_headers
        )

    assert response.status_code == 200
    created = response.json()["created_task"]
    assert created["title"] == "Revisar relatório financeiro"
    assert created["priority"] == "urgent"
    assert created["department"] == "Comercial"
    assert created["status"] == "pending"


async def test_chat_invalid_tool_args_are_retried(
    async_client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    # First attempt has an invalid priority; the tool validation sends the
    # error back to the model, which fixes it on the second attempt.
    model = _script(
        ("create_task_tool", {"title": "Ligar", "priority": "max", "department": "X"}),
        ("create_task_tool", {"title": "Ligar p/ cliente", "department": "Vendas"}),
    )

    with agent.override(model=model):
        response = await async_client.post(
            "/v1/chat", json={"message": "..."}, headers=auth_headers
        )

    assert response.status_code == 200
    assert response.json()["created_task"]["title"] == "Ligar p/ cliente"
    assert len(await _list(async_client, auth_headers)) == 1


async def test_chat_without_tool_call_creates_nothing(
    async_client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    with agent.override(model=_script()):
        response = await async_client.post(
            "/v1/chat", json={"message": "Olá!"}, headers=auth_headers
        )

    assert response.status_code == 200
    assert response.json() == {"reply": "Pronto!", "created_task": None}
    assert await _list(async_client, auth_headers) == []


async def test_chat_list_tasks_only_sees_current_user(
    async_client: AsyncClient,
    auth_headers: dict[str, str],
    other_auth_headers: dict[str, str],
) -> None:
    for headers, title in (
        (auth_headers, "Minha tarefa"),
        (other_auth_headers, "Do Bruno"),
    ):
        await async_client.post(
            "/v1/tasks",
            json={"title": title, "priority": "urgent", "department": "TI"},
            headers=headers,
        )

    seen: list[Any] = []

    def respond(messages: list[ModelMessage], info: AgentInfo) -> ModelResponse:
        if returns := _tool_returns(messages):
            seen.append(returns[-1].content)
            return ModelResponse(parts=[TextPart("Aqui estão.")])
        return ModelResponse(
            parts=[ToolCallPart("list_tasks_tool", {"priority": "urgent"})]
        )

    with agent.override(model=FunctionModel(respond)):
        response = await async_client.post(
            "/v1/chat",
            json={"message": "Quais são minhas tarefas urgentes?"},
            headers=auth_headers,
        )

    assert response.status_code == 200
    assert response.json()["created_task"] is None
    result = seen[0]
    assert result["total"] == 1
    assert [task["title"] for task in result["tasks"]] == ["Minha tarefa"]
    # Only the fields the model needs are sent to it
    assert set(result["tasks"][0]) == {"title", "status", "priority", "department"}
    assert "Do Bruno" not in json.dumps(result)


@pytest.mark.parametrize(
    ("error", "expected_status"),
    [
        (ModelHTTPError(status_code=500, model_name="fake"), 503),
        (ModelHTTPError(status_code=429, model_name="fake"), 503),
        (ModelAPIError(model_name="fake", message="connection refused"), 503),
        (ModelTimeoutError(model_name="fake", message="timeout"), 504),
        (UnexpectedModelBehavior("garbage output"), 502),
    ],
    ids=["provider-500", "rate-limit", "connection", "timeout", "invalid-output"],
)
async def test_chat_handles_llm_failure(
    async_client: AsyncClient,
    auth_headers: dict[str, str],
    error: Exception,
    expected_status: int,
) -> None:
    def failing_model(messages: list[ModelMessage], info: AgentInfo) -> ModelResponse:
        raise error

    with agent.override(model=FunctionModel(failing_model)):
        response = await async_client.post(
            "/v1/chat", json={"message": "Crie uma tarefa"}, headers=auth_headers
        )

    assert response.status_code == expected_status
    assert response.json()["detail"].startswith("AI service")
    assert await _list(async_client, auth_headers) == []
