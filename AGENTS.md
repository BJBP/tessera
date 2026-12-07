# Tessera — AGENTS.md

## Qué es

Tessera es un esqueleto para paneles web modulares: servidor FastAPI + panel React/Vite, con arranque por Docker Compose
o sin Docker. Un panel es un conjunto de módulos; cada módulo aporta bloques, páginas o ambas cosas. Las pantallas de
bloques (Inicio) tienen tres niveles: por defecto, la de la organización y la propia de cada persona.

Fases: 1 esqueleto, 2 núcleo, 3 servidor y estado compartido, 4 módulos de ejemplo, 5 bloques HTML y Creador,
6 cierre (README y revisión). Estado y decisiones en `docs/plans/tessera.md`; pendientes en `docs/backlog.md`.

## Mapa de carpetas

- Raíz: `README.md` (para quien usa el proyecto, en inglés), `AGENTS.md` (este archivo), `LICENSE` (MIT), `.gitignore`,
  `.gitattributes`, `.env.example` (se copia a `.env` la primera vez), `docker-compose.yml`, `run.sh`.
- `docs/plans/tessera.md` — plan y estado de las fases; `docs/backlog.md` — pendientes, sin probar y sugerencias.
- `apps/server/` — servidor FastAPI (Python 3.12):
  - `main.py` — la app, CORS, salud (`/api/health`), login de demostración con JWT (`/api/auth/login`, `/api/auth/me`).
    Aquí se registran los routers.
  - `auth.py` — usuarios de demostración y `get_current_user`; `db.py` — SQLite (`apps/server/data/`, fuera de git).
  - `ui_state.py` — estado compartido de las pantallas (`/api/ui/state`) con revisiones (409), validación (422) y solo
    administradores escriben (403).
  - `samples.py` — datos de ejemplo del gráfico (`/api/samples/{series}`).
  - `notes.py` — notas por usuario (`/api/notes`).
  - `html_blocks.py` y `html_block_rules.py` — bloques HTML de la organización (`/api/html-blocks`) y sus reglas.
  - `tests/` — pruebas con pytest.
- `apps/web/` — panel Vite + React 18 + TypeScript estricto:
  - `src/core/` — núcleo puro en `.ts` que no importa React (módulos, opciones, pantallas, fondo, menú, tema, bloques HTML).
    `src/core/ui/` — pantallas de bloques (selector, ⚙, editor, Módulos, fondo).
  - `src/modules/` — código de los módulos; `index.ts` tiene la lista `MODULES`. Cada módulo tiene su carpeta.
  - `src/pages/` — inicio de sesión, Inicio, Configuración › Módulos y Creador (`/creator`, solo administradores).
  - `src/htmlBlocks/` — marco sandbox de los bloques HTML, API y hook.
  - `src/components/` — cáscara (barra superior, menú, tema) y componentes base (`shared/`).
  - `src/locales/` — textos `es.json` (por defecto) y `en.json`. Todo texto visible sale de aquí.
  - `src/api.ts`, `src/auth.ts`, `src/session.tsx`, `src/sharedPort.ts`, `src/i18n.ts`, `src/main.css` — conexión, sesión y estilos.
  - `tests/*.test.cjs` — pruebas del panel con `node:test` (lógica pura y lectura de fuentes).
  - `public/` — recursos estáticos (fondo de ejemplo); `nginx/` y `Dockerfile` — imagen de Docker.
- `modules/<id>/module.json` — datos de cada módulo (id, nombre, versión, categoría, tipo). Coincide con su manifiesto.
  Ejemplos: `hello`, `clock`, `chart`, `image`, `notes`.
- `scripts/new-module.sh <id>` — crea un módulo nuevo desde una plantilla (`--help` explica el uso).

## Cómo arrancar y probar

- `./run.sh` — levanta `web` y `server` con Docker Compose (sin probar en un equipo limpio; ver `docs/backlog.md`).
- `./run.sh dev` — sin Docker: `uvicorn` (`apps/server`, puerto 8020) y `npm run dev` (`apps/web`, puerto 5180).
  Antes de la primera vez: `cd apps/web && npm install` (el script no instala las dependencias del panel).
- Servidor: `cd apps/server && python3 -m venv .venv && .venv/bin/pip install -r requirements.txt`, y después
  `.venv/bin/python -m pytest -q`. `./run.sh dev` también crea `apps/server/.venv`.
- Panel: `cd apps/web && npm install`, y después `npm run typecheck && npm run build && npm test`.
- Pruebas que no necesitan red ni servidores arrancados: las dos anteriores.

## Reglas del proyecto

- Código, nombres de archivo y comentarios en inglés. Textos visibles en `src/locales/` (es y en).
- Núcleo puro en `apps/web/src/core`: archivos `.ts` que no importan React, probables con `node --test`.
- Cada módulo: `modules/<id>/module.json` + `apps/web/src/modules/<id>/`, y su entrada en `MODULES`.
- Pruebas del panel en `apps/web/tests/*.test.cjs`; pruebas del servidor en `apps/server/tests/`.
- Backlog en `docs/backlog.md`. Lo que no se pudo probar en el navegador va ahí, no se da por hecho.
- Sin datos de clientes, empresas, países o marcas: ejemplos neutros.
