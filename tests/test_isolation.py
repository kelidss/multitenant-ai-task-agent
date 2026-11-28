"""Per-user isolation tests: a user can never see or change another user's tasks.

Accessing someone else's task must answer 404 (not 403), so the API does not
even reveal that the task exists.
"""

from typing import Any

import pytest
from httpx import AsyncClient


@pytest.fixture
async def other_user_task(
    async_client: AsyncClient, other_auth_headers: dict[str, str]
) -> dict[str, Any]:
    """A task owned by `other_user`."""
    response = await async_client.post(
        "/v1/tasks",
        json={
            "title": "Bruno's private task",
            "description": "Confidential",
            "priority": "urgent",
            "department": "Legal",
        },
        headers=other_auth_headers,
    )
    assert response.status_code == 201
    return response.json()


async def test_user_cannot_list_other_user_tasks(
    async_client: AsyncClient,
    auth_headers: dict[str, str],
    other_user_task: dict[str, Any],
) -> None:
    await async_client.post(
        "/v1/tasks",
        json={"title": "Ana's task", "department": "Sales"},
        headers=auth_headers,
    )

    response = await async_client.get("/v1/tasks", headers=auth_headers)

    body = response.json()
    assert body["total"] == 1
    assert other_user_task["id"] not in {task["id"] for task in body["items"]}


async def test_user_cannot_get_other_user_task(
    async_client: AsyncClient,
    auth_headers: dict[str, str],
    other_user_task: dict[str, Any],
) -> None:
    response = await async_client.get(
        f"/v1/tasks/{other_user_task['id']}", headers=auth_headers
    )

    assert response.status_code == 404


async def test_user_cannot_update_or_delete_other_user_task(
    async_client: AsyncClient,
    auth_headers: dict[str, str],
    other_auth_headers: dict[str, str],
    other_user_task: dict[str, Any],
) -> None:
    url = f"/v1/tasks/{other_user_task['id']}"

    patch = await async_client.patch(
        url, json={"title": "Hacked", "status": "completed"}, headers=auth_headers
    )
    delete = await async_client.delete(url, headers=auth_headers)

    assert patch.status_code == 404
    assert delete.status_code == 404

    # The owner still sees the task unchanged
    owner_view = await async_client.get(url, headers=other_auth_headers)
    assert owner_view.status_code == 200
    assert owner_view.json() == other_user_task
