# Deploying BolaLikha (Single Docker Container)

**Live Production Deployment:** [https://bolalikha.onrender.com](https://bolalikha.onrender.com) &nbsp;·&nbsp; **Health:** [`/api/health`](https://bolalikha.onrender.com/api/health) &nbsp;·&nbsp; **API Docs:** [`/docs`](https://bolalikha.onrender.com/docs) &nbsp;·&nbsp; **Blueprint:** [`render.yaml`](../render.yaml) (auto-deploys on every push to `main`).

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

### Option A: Render 1-Click Blueprint (recommended · auto-deploys on every `git push`)
This repo includes [`render.yaml`](../render.yaml) at the root — it configures Docker, `healthCheckPath: /api/health`, `autoDeployTrigger: commit` on `main`, and every non-secret env var automatically.

1. First rotate the Sarvam API key in your Sarvam dashboard if it was ever shared.
2. Go to [dashboard.render.com](https://dashboard.render.com/) and sign in with GitHub.
3. Click **New +** → **Blueprint**.
4. Select your repo **`2KRISHNAYADAV/BolaLikha`** (`main` branch).
5. Render detects `render.yaml` and prompts for **`SARVAM_API_KEY`** — paste your rotated key there (never in Git).
6. Click **Apply / Deploy Blueprint**. Render builds the Docker image (~2–4 min), checks `/api/health`, and gives you a live `https://bolalikha.onrender.com` URL.
7. Every future `git push` to `main` automatically rebuilds and redeploys — if a build fails, the previous healthy version stays live.

*(Manual Web Service option: **New + → Web Service → Docker** → add `SARVAM_API_KEY` and `APP_ENV=prod` → Deploy.)*

### Option B: Railway / Fly.io
- Same Dockerfile works directly: set `SARVAM_API_KEY` and `APP_ENV=prod` as secrets.
- Mount a small persistent volume at `/app/data` if you want sessions to survive restarts (otherwise ephemeral disk resets sessions on restart, which is even friendlier for privacy).
