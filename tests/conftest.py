"""
Test Configuration & Fixtures
==============================
Test database strategy: one transaction per test, rolled back at the end.

- Tests use a separate database (`<dev db name>_test`, or TEST_DATABASE_URL),
  created automatically if it does not exist. The dev database is never touched.
- The schema is recreated once per test session from `Base.metadata`.
- Each test runs inside an outer transaction that is rolled back afterwards.
  The session uses `join_transaction_mode="create_savepoint"`, so the
  `commit()` calls made by repositories become SAVEPOINTs and nothing leaks
  between tests.

The AI agents are never called for real: tests use PydanticAI's `TestModel`
(see https://ai.pydantic.dev/testing/).
"""

import asyncio
import os
from collections.abc import AsyncGenerator, Iterator

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import make_url, text
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.pool import NullPool

from app.api.deps import get_db
from app.config import settings
from app.core.security import create_access_token, hash_password
from app.main import app
from app.models import Base, User

TEST_PASSWORD = "password123"

# Tests sign tokens with their own key (32+ bytes, as recommended for HS256),
# so they do not depend on the JWT_SECRET_KEY of the developer's .env.
settings.JWT_SECRET_KEY = "test-secret-key-with-at-least-32-bytes"


def _test_database_url() -> str:
    """Return TEST_DATABASE_URL or the dev URL with a `_test` database name."""
    if url := os.getenv("TEST_DATABASE_URL"):
        return url
    dev_url = make_url(settings.DATABASE_URL)
    return dev_url.set(database=f"{dev_url.database}_test").render_as_string(
        hide_password=False
    )


TEST_DATABASE_URL = _test_database_url()


async def _prepare_database() -> None:
    """Create the test database if needed and (re)create all tables."""
    url = make_url(TEST_DATABASE_URL)

    admin_engine = create_async_engine(
        url.set(database="postgres"), isolation_level="AUTOCOMMIT"
    )
    async with admin_engine.connect() as conn:
        exists = await conn.scalar(
            text("SELECT 1 FROM pg_database WHERE datname = :name"),
            {"name": url.database},
        )
        if not exists:
            await conn.execute(text(f'CREATE DATABASE "{url.database}"'))
    await admin_engine.dispose()

    engine = create_async_engine(url)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    await engine.dispose()


@pytest.fixture(scope="session", autouse=True)
def _database() -> Iterator[None]:
    """Prepare the test database once per test session."""
    asyncio.run(_prepare_database())
    yield


@pytest.fixture
async def db_session() -> AsyncGenerator[AsyncSession, None]:
    """Session bound to a transaction that is rolled back after the test."""
    engine = create_async_engine(TEST_DATABASE_URL, poolclass=NullPool)
    async with engine.connect() as conn:
        transaction = await conn.begin()
        session = AsyncSession(
            bind=conn,
            expire_on_commit=False,
            join_transaction_mode="create_savepoint",
        )
        try:
            yield session
        finally:
            await session.close()
            await transaction.rollback()
    await engine.dispose()


@pytest.fixture
async def async_client(db_session: AsyncSession) -> AsyncGenerator[AsyncClient, None]:
    """HTTP client that calls the FastAPI app in-process using the test session."""

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        yield client
    app.dependency_overrides.clear()


async def _create_user(db: AsyncSession, email: str, full_name: str) -> User:
    user = User(
        email=email,
        full_name=full_name,
        hashed_password=hash_password(TEST_PASSWORD),
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


@pytest.fixture
async def user(db_session: AsyncSession) -> User:
    """Main test user (password: TEST_PASSWORD)."""
    return await _create_user(db_session, "ana@example.com", "Ana Test")


@pytest.fixture
async def other_user(db_session: AsyncSession) -> User:
    """A second user, used to check per-user isolation."""
    return await _create_user(db_session, "bruno@example.com", "Bruno Test")


@pytest.fixture
def auth_headers(user: User) -> dict[str, str]:
    """Authorization header for `user`."""
    return {"Authorization": f"Bearer {create_access_token(str(user.id))}"}


@pytest.fixture
def other_auth_headers(other_user: User) -> dict[str, str]:
    """Authorization header for `other_user`."""
    return {"Authorization": f"Bearer {create_access_token(str(other_user.id))}"}
