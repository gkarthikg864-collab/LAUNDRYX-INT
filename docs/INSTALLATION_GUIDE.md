# LAUNDRYX Installation & Deployment Guide

## 1. Prerequisites

- **Node.js:** `v20+` (Verified on `v24.21.0`)
- **npm:** `v10+` (Verified on `11.19.0`)
- **Python:** `3.11+` (Verified on `3.12.10`)
- **Git:** `2.40+`

---

## 2. Local Development Setup

### Step 1: Configure Environment Variables

Copy the example environment files (or use defaults, which automatically initialize local SQLite and Vite proxy):

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### Step 2: Backend Setup (FastAPI + SQLite)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Verify the backend health endpoint at `http://127.0.0.1:8000/api/health` and interactive Swagger UI at `http://127.0.0.1:8000/docs`.

### Step 3: Frontend Setup (React + Vite + Tailwind CSS)

Open a second terminal at the project root:

```bash
cd frontend
npm install
npm run dev
```

Visit `http://localhost:5173` in your browser. Vite automatically proxies `/api/*` and `/uploads/*` requests to `http://127.0.0.1:8000`.

---

## 3. Running Automated Tests & Production Build

### Backend Integration Tests (`pytest`)
```bash
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

### Frontend Typecheck & Production Build
```bash
cd frontend
npm run typecheck
npm run build
```

The production static bundle is emitted to `frontend/dist/`.

---

## 4. Public Deployment Preparation

> **Deployment Status Note:** Deployment configuration files are prepared in the repository; the application has not yet been deployed to public hosting endpoints. Replace placeholder URLs once deployed.

### Frontend on Vercel or Netlify
- **Vercel:** Root directory `vercel.json` is preconfigured for Vite SPA routing (`frontend/dist`). Set environment variable `VITE_API_BASE_URL=https://<your-render-backend>.onrender.com/api`.
- **Netlify:** Root directory `netlify.toml` is preconfigured (`base = "frontend"`, `command = "npm run build"`, `publish = "dist"`, SPA `/* -> /index.html` rewrite). Set `VITE_API_BASE_URL` in Netlify site environment settings.

### Backend on Render
- Root `render.yaml` defines the `laundryx-api` Python web service with a persistent 1 GB disk mounted at `/var/data` for `laundryx.db` and uploaded evidence images (`/var/data/uploads`).
- Set `LAUNDRYX_CORS_ORIGINS` on Render to your deployed Vercel/Netlify origin (e.g. `https://laundryx-lpu.vercel.app`).
- **Database Upgrade Option:** For multi-instance horizontal scaling beyond a single Render disk, migrate `backend/app/database.py` to managed PostgreSQL (e.g. Neon, Supabase, or Render PostgreSQL) via `DATABASE_URL` and `psycopg`.
