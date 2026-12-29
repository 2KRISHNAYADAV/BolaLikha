"""FastAPI entrypoint for BolaLikha."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.routes import router as api_router
from app.core.config import REPO_ROOT, get_settings

app = FastAPI(
    title="BolaLikha API",
    description="Check spoken financial promises against written documents.",
    version="0.5.0",
)

app.add_middleware(GZipMiddleware, minimum_size=512)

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
async def add_cache_and_security_headers(request, call_next):
    # Fresh HTML on deploy; immutable caching on hashed Vite assets; light security headers.
    response = await call_next(request)
    path = request.url.path
    content_type = response.headers.get("content-type", "")
    if "text/html" in content_type:
        response.headers["Cache-Control"] = "no-store"
    elif path.startswith("/assets/"):
        response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    elif path.endswith((".gif", ".jpg", ".jpeg", ".png", ".webp", ".svg")):
        response.headers.setdefault("Cache-Control", "public, max-age=86400")
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    return response


# Serve built React frontend at / so http://localhost:8000 works directly
# (both locally after `npm run build` and inside the single Docker container).
FRONTEND_DIST = REPO_ROOT / "frontend" / "dist"
if FRONTEND_DIST.exists():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIST), html=True), name="frontend")
