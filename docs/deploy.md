# Deploying BolaLikha (Single Docker Container)

BolaLikha runs as **one container**: Node builds `frontend/dist`, and FastAPI (`python:3.12-slim`) serves both `/api/*` and the static React app on `$PORT` (default `8000`).

> **Security:** Never bake `.env` or `SARVAM_API_KEY` into the Docker image. Always pass `SARVAM_API_KEY` as a runtime environment variable or platform secret.

## Run Locally with Docker

```powershell
# Build image from repo root
docker build -t bolalikha:latest .

# Run container (passing .env at runtime)
docker run --rm -p 8000:8000 --env-file .env -v bolalikha_data:/app/data bolalikha:latest
```

Open `http://localhost:8000`. Health endpoint: `http://localhost:8000/api/health`.

## Cloud Deploy Options (No Code Changes Needed)

### Option A: Render (easiest free/hobby tier)
1. Push your repo to GitHub (`.env` is gitignored).
2. Create a new **Web Service** on Render → select `2KRISHNAYADAV/BolaLikha`.
3. Runtime: **Docker** (auto-detects root `Dockerfile`).
4. Add environment variables:
   - `SARVAM_API_KEY` = your rotated Sarvam API key
   - `APP_ENV` = `prod`
5. Deploy! Render injects `PORT` automatically and checks `/api/health`.

### Option B: Railway / Fly.io
- Same Dockerfile works directly: set `SARVAM_API_KEY` and `APP_ENV=prod` as secrets.
- Mount a small persistent volume at `/app/data` if you want sessions to survive restarts (otherwise ephemeral disk resets sessions on restart, which is even friendlier for privacy).
