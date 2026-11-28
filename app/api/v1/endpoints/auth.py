"""Authentication endpoints: register, login and current user."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm

from app.api.deps import CurrentUser, DbSession
from app.core.security import create_access_token
from app.models.user import User
from app.schemas.auth import RegisterRequest, TokenResponse, UserResponse
from app.services import auth_service

router = APIRouter()


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a user account",
    responses={409: {"description": "Email already registered"}},
)
async def register(
    data: RegisterRequest,
    db: DbSession,
) -> User:
    """Create a new user. The password is stored as a bcrypt hash.

    The email is normalized (trimmed and lowercased) before being saved.
    """
    try:
        return await auth_service.register_user(db, data)
    except auth_service.EmailAlreadyRegisteredError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered",
        ) from None


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Log in and get a JWT",
    responses={401: {"description": "Invalid email or password"}},
)
async def login(
    form: Annotated[OAuth2PasswordRequestForm, Depends()],
    db: DbSession,
) -> TokenResponse:
    """Validate the credentials and return a Bearer access token.

    Send the data as `application/x-www-form-urlencoded` (OAuth2 password
    flow): put the **email in the `username` field** and the password in
    `password`. This is what makes the "Authorize" button in Swagger work.
    """
    try:
        user = await auth_service.authenticate(db, form.username, form.password)
    except auth_service.InvalidCredentialsError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        ) from None

    return TokenResponse(access_token=create_access_token(str(user.id)))


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Get the authenticated user",
    responses={401: {"description": "Missing, invalid or expired token"}},
)
async def me(current_user: CurrentUser) -> User:
    """Return the user that owns the Bearer token."""
    return current_user
