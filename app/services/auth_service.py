"""Authentication business rules: registration and credential checks."""

import logging

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_password, verify_password
from app.models.user import User
from app.repositories import user_repository
from app.schemas.auth import RegisterRequest

logger = logging.getLogger(__name__)


class EmailAlreadyRegisteredError(Exception):
    """Raised when trying to register an email that is already in use."""


class InvalidCredentialsError(Exception):
    """Raised when the email/password pair does not match an active user."""


async def register_user(db: AsyncSession, data: RegisterRequest) -> User:
    """Create a user with a hashed password.

    Raises:
        EmailAlreadyRegisteredError: if the email is already taken.
    """
    if await user_repository.get_by_email(db, data.email) is not None:
        raise EmailAlreadyRegisteredError

    user = User(
        email=data.email,
        full_name=data.full_name,
        hashed_password=hash_password(data.password),
    )
    user = await user_repository.create(db, user)
    logger.info("user_registered", extra={"user_id": str(user.id)})
    return user


async def authenticate(db: AsyncSession, email: str, password: str) -> User:
    """Return the active user matching the credentials.

    The same error is raised for "unknown email", "wrong password" and
    "inactive user", so the response never reveals which emails exist.

    Raises:
        InvalidCredentialsError: if the credentials are not valid.
    """
    user = await user_repository.get_by_email(db, email.strip().lower())
    if (
        user is None
        or not user.is_active
        or not verify_password(password, user.hashed_password)
    ):
        logger.info("login_failed")
        raise InvalidCredentialsError

    logger.info("login_succeeded", extra={"user_id": str(user.id)})
    return user
