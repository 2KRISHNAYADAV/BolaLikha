"""FastAPI entrypoint for BolaLikha."""

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.routes import router as api_router
from app.core.config import get_settings

app = FastAPI(
    title="BolaLikha API",
    description="Check spoken financial promises against written documents.",
    version="0.2.0",
)

# Dev CORS so Vite on localhost:5173 can call FastAPI on localhost:8000.
settings = get_settings()
if settings.app_env == "dev":
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

app.include_router(api_router)

# In production (single Docker container), mount the built React frontend at /.
FRONTEND_DIST = Path(__file__).resolve().parents[3] / "frontend" / "dist"
if FRONTEND_DIST.exists():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIST), html=True), name="frontend")
