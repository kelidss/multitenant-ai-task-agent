"""
Shared Dependencies (Dependency Injection)
==========================================
FastAPI dependencies used across routes via `Depends(...)`.

Routes use the `Annotated` aliases below, e.g.:

    async def list_tasks(current_user: CurrentUser, db: DbSession): ...
"""

from collections.abc import AsyncGenerator
from typing import Annotated
from uuid import UUID

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import async_session_maker
from app.core.security import decode_access_token
from app.models.user import User
from app.repositories import user_repository

# Tells FastAPI/Swagger where the token comes from. Thanks to this, the
# "Authorize" button in Swagger UI (/docs) works with your login endpoint.
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/v1/auth/login")


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Yield an async database session and close it at the end of the request."""
    async with async_session_maker() as session:
        yield session


DbSession = Annotated[AsyncSession, Depends(get_db)]


async def get_current_user(
    token: Annotated[str, Depends(oauth2_scheme)],
    db: DbSession,
) -> User:
    """Return the user authenticated by the Bearer token.

    Raises 401 when the token is missing, invalid or expired, or when the
    user no longer exists or is inactive.
    """
    credentials_error = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = decode_access_token(token)
        user_id = UUID(payload["sub"])
    except (jwt.InvalidTokenError, KeyError, ValueError, TypeError):
        raise credentials_error from None

    user = await user_repository.get_by_id(db, user_id)
    if user is None or not user.is_active:
        raise credentials_error
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]
