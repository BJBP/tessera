# Tessera — AGENTS.md

## Qué es

Tessera es un esqueleto (fase 1) para paneles web modulares: servidor FastAPI + panel React/Vite, con arranque por Docker Compose o sin Docker.

## Mapa de carpetas

- `README.md`, `LICENSE`, `.gitignore`, `.gitattributes`, `.env.example`, `docker-compose.yml`, `run.sh`
- `AGENTS.md` (este archivo), `docs/plans/tessera.md`, `docs/backlog.md`
- `apps/server/` — servidor FastAPI (Python 3.12): `/api/health`, login de demostración con JWT, `/api/auth/me`.
- `apps/web/` — panel Vite + React 18 + TypeScript estricto: login, marco (barra superior, barra lateral vacía, página Inicio).
- `modules/<id>/module.json` — módulos (fase 2+).
- `scripts/new-module.sh <id>` — crea un módulo nuevo desde una plantilla (`--help` explica el uso).
- `apps/server/html_blocks.py` y `html_block_rules.py` — bloques HTML de la organización (`/api/html-blocks`).
- `apps/web/src/htmlBlocks/` — marco sandbox de los bloques HTML, API y hook; `apps/web/src/pages/Creator.tsx` (`/creator`, solo administradores).
- `apps/web/src/core/` — núcleo puro en `.ts` que no importa React, para probar con `node --test`.
- `apps/web/tests/*.test.cjs` — pruebas del panel con `node:test`.
- `apps/server/tests/` — pruebas del servidor con `pytest`.

## Cómo arrancar y probar

- `./run.sh` — levanta `web` y `server` con Docker Compose.
- `./run.sh dev` — sin Docker: `uvicorn` (`apps/server`) y `npm run dev` (`apps/web`).
- Servidor: `python3 -m venv .venv && .venv/bin/pip install -r requirements.txt && .venv/bin/python -m pytest -q`
- Panel: `cd apps/web && npm install && npm run typecheck && npm run build && npm test`

## Reglas del proyecto

- Código, nombres de archivo y comentarios en inglés.
- Núcleo puro en `apps/web/src/core`: archivos `.ts` que no importan React, probables con `node --test`.
- Cada módulo: `modules/<id>/module.json` + `apps/web/src/modules/<id>/`.
- Pruebas del panel en `apps/web/tests/*.test.cjs`.
- Backlog en `docs/backlog.md`.
- Sin datos de clientes, empresas, países o marcas: ejemplos neutros.
