"""LAUNDRYX FastAPI application entry point."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import get_settings
from app.database import db_session, init_db
from app.routers import (
    analytics,
    auth,
    batches,
    complaints,
    demo,
    items,
    notifications,
    pickups,
    requests as laundry_requests,
    schedules,
    users,
)
from app.seed import seed_database


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings = get_settings()
    settings.ensure_directories()
    init_db()
    with db_session() as conn:
        seed_database(conn)
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version="1.0.0",
        description=(
            "REST API for LAUNDRYX – Smart Hostel Laundry Management System "
            "(LPU Integrated Project INT · P21 Laundry Day Roulette)."
        ),
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    settings.upload_dir.mkdir(parents=True, exist_ok=True)
    app.mount(
        "/uploads",
        StaticFiles(directory=str(settings.upload_dir)),
        name="uploads",
    )

    @app.get("/api/health", tags=["Health"])
    def health_check():
        return {
            "status": "ok",
            "app": "LAUNDRYX",
            "tagline": "Every Cloth Accounted For. Every Laundry Day Predictable.",
            "project_code": "P21",
            "demo_mode": settings.demo_mode,
        }

    for mod in (
        auth,
        laundry_requests,
        batches,
        items,
        complaints,
        pickups,
        schedules,
        analytics,
        notifications,
        users,
        demo,
    ):
        app.include_router(mod.router, prefix="/api")

    return app


app = create_app()
