# AI Kathputli — Jaipur Heritage Edition

Real-time Rajasthani digital puppet theatre powered by browser **MediaPipe Hands (60 FPS)** webcam tracking, a local **Ollama** AI Sutradhar named **Hardik**, **FastAPI + WebSockets**, **Angular 19 + Tailwind CSS**, and **PostgreSQL** telemetry.

---

## Architecture Overview

- **Guest Live Stage (`/`)**: No login required. Features an ornate Makrana marble & gold Torana arch stage, animated SVG puppets (**Leheriya Sutradhar** & **Bandhani Nrityangana**), Picture-in-Picture webcam hand-landmark tracker with static skeleton fallback, gesture simulation controls (`Namaste / Pranam`, `Wave`, `Spin`, `Folk Dance`), Jaipur Heritage Quiz, Hindi/Hinglish Push-to-Talk & Web Speech TTS, and a 4-stage live telemetry pipeline.
- **Admin Login (`/admin/login`)**: Jaipur Jharokha glassmorphism login card with JWT authentication (`director@aikathputli.in`).
- **Admin Control Dashboard (`/admin/dashboard`)**: Protected control room with KPI overview, Ollama Engine Manager (model switcher, temperature slider, live SSE `POST /api/admin/ollama/pull` progress bar), Hardik Persona & System Prompt Editor, Cultural Quiz CRUD Manager, and live auto-refreshing Session & Gesture Logs.

---

## 1. Local PostgreSQL Setup (`aikatputli`)

Ensure PostgreSQL is running locally (default local installation runs on port `5432`; if your instance runs on port `5006`, set `POSTGRES_PORT=5006` in `backend/.env`).

Create the `aikatputli` database:

```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -h 127.0.0.1 -p 5432 -U postgres -c "CREATE DATABASE aikatputli;"
```

Update `backend/.env` with your PostgreSQL credentials (`POSTGRES_PASSWORD`, `POSTGRES_PORT`, `POSTGRES_DB=aikatputli`), then run the auto-init and seed script (also runs automatically on FastAPI startup):

```powershell
cd backend
.venv\Scripts\python.exe scripts\init_db.py
```

Default seeded Admin credentials (override in `backend/.env`):
- **Email**: `director@aikathputli.in`
- **Password**: `Hardik@Jaipur2026`

---

## 2. Pull Local Ollama Models

Ensure Ollama is running on `http://localhost:11434` and pull the base models:

```bash
ollama pull llama3.2
ollama pull gemma2
ollama pull qwen2.5
```

*(Note: If `llama3.2` is not pulled yet, the backend automatically resolves `llama3.2` to an installed variant such as `llama3.2:1b` if present.)*

---

## 3. Backend Setup & Run (`uv` + FastAPI)

### Windows PowerShell
```powershell
cd backend
uv venv .venv --python 3.12
.venv\Scripts\Activate.ps1
uv pip install -e ".[dev]"
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### macOS / Linux
```bash
cd backend
uv venv .venv --python 3.12
source .venv/bin/activate
uv pip install -e ".[dev]"
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Verify health: `http://127.0.0.1:8000/api/health`

---

## 4. Frontend Setup & Run (Angular + Tailwind CSS)

```bash
cd frontend
npm install
npm start
```

(`npm start` runs `ng serve --proxy-config proxy.conf.json` on `http://localhost:4200`, proxying `/api` and `/ws` to FastAPI on port `8000`.)
