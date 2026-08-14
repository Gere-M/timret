"""
Timret Matchmaking Platform — Main FastAPI Application
"""
import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.core.database import init_db, close_db
from app.core.redis import close_redis

log = logging.getLogger("timret")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # ── Startup ──────────────────────────────────────────────────────
    logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
    log.info("Starting Timret API v%s", settings.APP_VERSION)

    await init_db()
    log.info("Database ready: %s", settings.DATABASE_URL.split("///")[-1])

    Path("./uploads/profiles").mkdir(parents=True, exist_ok=True)
    Path("./uploads/voice").mkdir(parents=True, exist_ok=True)
    Path("./data/chroma").mkdir(parents=True, exist_ok=True)

    log.info("Timret API startup complete — http://localhost:%s", settings.PORT)
    log.info("API docs: http://localhost:%s/api/docs", settings.PORT)

    yield

    # ── Shutdown ─────────────────────────────────────────────────────
    log.info("Shutting down...")
    await close_db()
    await close_redis()


def create_application() -> FastAPI:
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description="AI-powered matchmaking for Ethiopians.",
        docs_url="/api/docs",
        redoc_url="/api/redoc",
        openapi_url="/api/openapi.json",
        lifespan=lifespan,
    )

    # ── Middleware ───────────────────────────────────────────────────
    app.add_middleware(GZipMiddleware, minimum_size=1000)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["*"],
        expose_headers=["*"],
    )

    @app.middleware("http")
    async def security_headers(request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        return response

    @app.exception_handler(Exception)
    async def global_exception_handler(request: Request, exc: Exception):
        log.error("Unhandled error: %s %s — %s", request.method, request.url.path, exc)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"detail": "An internal error occurred."},
        )

    # ── Routes ───────────────────────────────────────────────────────
    from app.api.routes.auth import router as auth_router
    from app.api.routes.profiles import router as profiles_router
    from app.api.routes.matches import router as matches_router
    from app.api.routes.messages import router as messages_router
    from app.api.routes.admin import router as admin_router
    from app.api.routes.notifications import router as notifications_router
    from app.api.routes.family import router as family_router
    from app.websockets.handler import ws_router

    prefix = settings.API_V1_PREFIX
    app.include_router(auth_router,          prefix=prefix)
    app.include_router(profiles_router,      prefix=prefix)
    app.include_router(matches_router,       prefix=prefix)
    app.include_router(messages_router,      prefix=prefix)
    app.include_router(admin_router,         prefix=prefix)
    app.include_router(notifications_router, prefix=prefix)
    app.include_router(family_router,        prefix=prefix)
    app.include_router(ws_router)

    # Serve local uploads in dev
    Path("./uploads").mkdir(exist_ok=True)
    app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

    @app.get("/health", tags=["Health"])
    async def health():
        return {"status": "healthy", "version": settings.APP_VERSION}

    @app.get("/", tags=["Root"])
    async def root():
        return {
            "name": settings.APP_NAME,
            "version": settings.APP_VERSION,
            "docs": "/api/docs",
        }

    return app


app = create_application()
