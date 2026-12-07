# Tessera

Modular panel starter: React + TypeScript + Vite frontend, FastAPI + SQLite backend, Docker Compose launcher.

*Screenshot pending.*

## Demo accounts

| Email | Password | Role |
|-------|----------|------|
| admin@example.com | admin123 | admin |
| user@example.com | user123 | user |

## How to start

`./run.sh` — starts `web` and `server` with Docker Compose.

`./run.sh dev` — starts without Docker: `uvicorn` for the server and `npm run dev` for the panel.

## Structure

- `README.md`, `LICENSE` (MIT, Tessera contributors), `.gitignore`, `.gitattributes`, `.env.example`, `docker-compose.yml`, `run.sh`
- `AGENTS.md`, `docs/plans/tessera.md`, `docs/backlog.md`
- `apps/server/` — FastAPI server (Python 3.12): health check, demo authentication with JWT.
- `apps/web/` — Vite + React 18 + TypeScript strict panel: login, shell (topbar, sidebar, Home page "Aquí irán tus bloques").
- `modules/<id>/module.json` — modules (phase 2+).
- `apps/web/src/core/` — pure core (no React imports), testable with `node --test`.
- `apps/web/tests/` — panel tests (`node --test`).
- `apps/server/tests/` — server tests (pytest).

No client, company, country or brand data: neutral examples only.
