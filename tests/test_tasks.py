"""Task CRUD endpoint tests."""

from typing import Any
from uuid import uuid4

import pytest
from httpx import AsyncClient

TASK_PAYLOAD = {
    "title": "Review financial report",
    "description": "Check Q3 numbers",
    "priority": "high",
    "department": "Finance",
}


async def _create(
    client: AsyncClient, headers: dict[str, str], **overrides: Any
) -> dict[str, Any]:
    response = await client.post(
        "/v1/tasks", json={**TASK_PAYLOAD, **overrides}, headers=headers
    )
    assert response.status_code == 201, response.text
    return response.json()


async def test_create_task(
    async_client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    body = await _create(async_client, auth_headers, title="  Review report  ")

    assert body["title"] == "Review report"
    assert body["status"] == "pending"
    assert body["priority"] == "high"
    assert body["department"] == "Finance"
    assert {"id", "created_at", "updated_at"} <= body.keys()
    assert "user_id" not in body


async def test_create_task_default_priority(
    async_client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    payload = {"title": "Call client", "department": "Sales"}
    response = await async_client.post("/v1/tasks", json=payload, headers=auth_headers)

    assert response.status_code == 201
    assert response.json()["priority"] == "medium"
    assert response.json()["description"] is None


@pytest.mark.parametrize(
    "payload",
    [
        {**TASK_PAYLOAD, "title": "ab"},
        {**TASK_PAYLOAD, "priority": "critical"},
        {**TASK_PAYLOAD, "department": "   "},
        {"title": "No department"},
    ],
    ids=["short-title", "invalid-priority", "blank-department", "missing-department"],
)
async def test_create_task_invalid_payload(
    async_client: AsyncClient, auth_headers: dict[str, str], payload: dict[str, Any]
) -> None:
    response = await async_client.post("/v1/tasks", json=payload, headers=auth_headers)

    assert response.status_code == 422


async def test_create_task_requires_auth(async_client: AsyncClient) -> None:
    response = await async_client.post("/v1/tasks", json=TASK_PAYLOAD)

    assert response.status_code == 401


async def test_list_tasks(
    async_client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    first = await _create(async_client, auth_headers, title="First task")
    second = await _create(async_client, auth_headers, title="Second task")

    response = await async_client.get("/v1/tasks", headers=auth_headers)

    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 2
    assert {task["id"] for task in body["items"]} == {first["id"], second["id"]}


async def test_list_tasks_filters_and_pagination(
    async_client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    await _create(async_client, auth_headers, title="Urgent one", priority="urgent")
    await _create(async_client, auth_headers, title="Urgent two", priority="urgent")
    await _create(async_client, auth_headers, title="Low one", priority="low")

    response = await async_client.get(
        "/v1/tasks",
        params={"priority": "urgent", "limit": 1},
        headers=auth_headers,
    )

    body = response.json()
    assert response.status_code == 200
    assert body["total"] == 2
    assert body["limit"] == 1
    assert len(body["items"]) == 1
    assert body["items"][0]["priority"] == "urgent"


async def test_list_tasks_invalid_limit(
    async_client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    response = await async_client.get(
        "/v1/tasks", params={"limit": 1000}, headers=auth_headers
    )

    assert response.status_code == 422


async def test_get_task(
    async_client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    created = await _create(async_client, auth_headers)

    response = await async_client.get(
        f"/v1/tasks/{created['id']}", headers=auth_headers
    )

    assert response.status_code == 200
    assert response.json() == created


async def test_get_missing_task(
    async_client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    response = await async_client.get(f"/v1/tasks/{uuid4()}", headers=auth_headers)

    assert response.status_code == 404
    assert response.json() == {"detail": "Task not found"}


async def test_update_task(
    async_client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    created = await _create(async_client, auth_headers)

    response = await async_client.patch(
        f"/v1/tasks/{created['id']}",
        json={"status": "in_progress"},
        headers=auth_headers,
    )

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "in_progress"
    # Fields not sent stay the same
    for field in ("title", "description", "priority", "department", "created_at"):
        assert body[field] == created[field]
    assert body["updated_at"] >= created["updated_at"]


async def test_update_task_clear_description(
    async_client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    created = await _create(async_client, auth_headers)

    response = await async_client.patch(
        f"/v1/tasks/{created['id']}",
        json={"description": None},
        headers=auth_headers,
    )

    assert response.status_code == 200
    assert response.json()["description"] is None


async def test_update_task_rejects_null_title(
    async_client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    created = await _create(async_client, auth_headers)

    response = await async_client.patch(
        f"/v1/tasks/{created['id']}", json={"title": None}, headers=auth_headers
    )

    assert response.status_code == 422


async def test_delete_task(
    async_client: AsyncClient, auth_headers: dict[str, str]
) -> None:
    created = await _create(async_client, auth_headers)

    response = await async_client.delete(
        f"/v1/tasks/{created['id']}", headers=auth_headers
    )
    assert response.status_code == 204
    assert response.content == b""

    response = await async_client.get(
        f"/v1/tasks/{created['id']}", headers=auth_headers
    )
    assert response.status_code == 404
