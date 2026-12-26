"""FastAPI entrypoint for BolaLikha."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.routes import router as api_router
from app.core.config import REPO_ROOT, get_settings

app = FastAPI(
    title="BolaLikha API",
    description="Check spoken financial promises against written documents.",
    version="0.4.0",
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


@app.middleware("http")
async def disable_html_cache(request, call_next):
    # Prevent browsers from serving a stale index.html that points at old hashed JS/CSS.
    response = await call_next(request)
    content_type = response.headers.get("content-type", "")
    if "text/html" in content_type:
        response.headers["Cache-Control"] = "no-store"
    return response


# Serve built React frontend at / so http://localhost:8000 works directly
# (both locally after `npm run build` and inside the single Docker container).
FRONTEND_DIST = REPO_ROOT / "frontend" / "dist"
if FRONTEND_DIST.exists():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIST), html=True), name="frontend")
