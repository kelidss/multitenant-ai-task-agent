"""Authentication endpoint tests."""

from datetime import UTC, datetime, timedelta

import jwt
from httpx import AsyncClient

from app.config import settings
from app.models import User
from tests.conftest import TEST_PASSWORD


async def test_register_success(async_client: AsyncClient) -> None:
    response = await async_client.post(
        "/v1/auth/register",
        json={
            "email": "  New.User@Example.com ",
            "full_name": "New User",
            "password": "supersecret",
        },
    )

    assert response.status_code == 201
    body = response.json()
    assert body["email"] == "new.user@example.com"
    assert body["full_name"] == "New User"
    assert {"id", "created_at"} <= body.keys()
    assert "password" not in body
    assert "hashed_password" not in body


async def test_register_duplicated_email(async_client: AsyncClient, user: User) -> None:
    response = await async_client.post(
        "/v1/auth/register",
        json={
            "email": user.email.upper(),
            "full_name": "Someone Else",
            "password": "supersecret",
        },
    )

    assert response.status_code == 409


async def test_register_short_password(async_client: AsyncClient) -> None:
    response = await async_client.post(
        "/v1/auth/register",
        json={"email": "x@example.com", "full_name": "X", "password": "short"},
    )

    assert response.status_code == 422


async def test_login_success(async_client: AsyncClient, user: User) -> None:
    response = await async_client.post(
        "/v1/auth/login",
        data={"username": user.email, "password": TEST_PASSWORD},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"

    me = await async_client.get(
        "/v1/auth/me",
        headers={"Authorization": f"Bearer {body['access_token']}"},
    )
    assert me.status_code == 200
    assert me.json()["id"] == str(user.id)


async def test_login_invalid_credentials(async_client: AsyncClient, user: User) -> None:
    response = await async_client.post(
        "/v1/auth/login",
        data={"username": user.email, "password": "wrong-password"},
    )

    assert response.status_code == 401


async def test_login_unknown_email(async_client: AsyncClient) -> None:
    response = await async_client.post(
        "/v1/auth/login",
        data={"username": "nobody@example.com", "password": TEST_PASSWORD},
    )

    assert response.status_code == 401


async def test_protected_route_without_token(async_client: AsyncClient) -> None:
    response = await async_client.get("/v1/auth/me")

    assert response.status_code == 401


async def test_protected_route_with_invalid_token(async_client: AsyncClient) -> None:
    response = await async_client.get(
        "/v1/auth/me", headers={"Authorization": "Bearer not-a-jwt"}
    )

    assert response.status_code == 401


async def test_protected_route_with_expired_token(
    async_client: AsyncClient, user: User
) -> None:
    expired = jwt.encode(
        {"sub": str(user.id), "exp": datetime.now(UTC) - timedelta(minutes=1)},
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )

    response = await async_client.get(
        "/v1/auth/me", headers={"Authorization": f"Bearer {expired}"}
    )

    assert response.status_code == 401
