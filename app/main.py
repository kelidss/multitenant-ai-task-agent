"""FastAPI application entrypoint."""

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.v1.router import router as api_v1_router
from app.config import settings
from app.core.exceptions import (
    AIInvalidResponseError,
    AIServiceError,
    AIServiceTimeoutError,
    NotFoundError,
)
from app.core.logging import setup_logging

setup_logging()

app = FastAPI(
    title=settings.APP_NAME,
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS: lets the React frontend (CORS_ORIGINS) call the API from the browser.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_v1_router)


@app.exception_handler(NotFoundError)
async def not_found_handler(request: Request, exc: NotFoundError) -> JSONResponse:
    """Convert domain "not found" errors (including other users' data) into 404."""
    return JSONResponse(
        status_code=status.HTTP_404_NOT_FOUND, content={"detail": exc.detail}
    )


_AI_ERROR_STATUS = {
    AIServiceTimeoutError: status.HTTP_504_GATEWAY_TIMEOUT,
    AIInvalidResponseError: status.HTTP_502_BAD_GATEWAY,
    AIServiceError: status.HTTP_503_SERVICE_UNAVAILABLE,
}


@app.exception_handler(AIServiceError)
async def ai_service_error_handler(
    request: Request, exc: AIServiceError
) -> JSONResponse:
    """Return a controlled 502/503/504 when the LLM provider fails (never a 500)."""
    return JSONResponse(
        status_code=_AI_ERROR_STATUS[type(exc)], content={"detail": exc.detail}
    )


@app.get("/health", tags=["health"])
async def health_check() -> dict[str, str]:
    """Liveness probe."""
    return {"status": "ok"}
