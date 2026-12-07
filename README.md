# Tessera

Tessera is a starter for modular web panels. A panel is a set of **modules**; each module brings **blocks**, **pages**
or both. The panel has a React + TypeScript + Vite front end and a FastAPI + SQLite back end, and it starts with
Docker Compose or without Docker.

## What it contains

- **Modules.** A module is a folder in `modules/<id>/` (its `module.json`) and a folder in `apps/web/src/modules/<id>/`
  (its code). The modules in `apps/web/src/modules/index.ts` appear in the panel. The example modules are `hello`,
  `clock`, `chart`, `image` and `notes`.
- **Blocks.** A block is a piece you place on a screen: a clock, a chart, a picture, a text.
- **Block screens.** The home page (Inicio) is a block screen. Press ✏ to edit it, «+ Añadir bloque» to add a block, ⚙
  on a block to change its options, and «Listo» to finish.
- **Three levels.** A screen has a default arrangement, one that an administrator saves for the whole organization
  («Guardar para la organización»), and each person's own changes. The most personal level wins.
- **HTML blocks.** An administrator writes a block in HTML at `/creator`. It runs in a sandboxed frame and can only
  read the data it declares.

Text sketch of the home page (labels in Spanish, the default language; not a screenshot):

```
Tessera                                       ☀ Claro   usuario@example.com  [Salir]
┌────────────┬──────────────────────────────────────────────────────────────┐
│ Inicio     │ Inicio                                                  ✏    │
│ Notas      │ ┌ Texto ───────┐ ┌ Reloj ───────────┐ ┌ Gráfico ───────────┐ │
│ Creador    │ │ Bienvenido…  │ │ 10:42            │ │ ▇▇ ▇▇▇ ▇▇▇▇ ▇▇     │ │
│ Configur.  │ │              │ │ 24 h · Lima      │ │ ene feb mar abr    │ │
│            │ └──────────────┘ └──────────────────┘ └────────────────────┘ │
│            │ [+ Añadir bloque]                                            │
└────────────┴──────────────────────────────────────────────────────────────┘
```

## Requirements

- Python 3.12 and Node.js 20 or newer (the Docker images use Python 3.12 and Node 22).
- Docker with Compose, only for the Docker start.

## How to start

Without Docker (the server on port 8020, the panel on port 5180):

```bash
cd apps/web && npm install && cd ../..   # first time only: the panel's dependencies
./run.sh dev                             # creates apps/server/.venv the first time
```

Open http://localhost:5180. `./run.sh dev` uses `python3` to create the server's virtual environment, so `python3`
must be Python 3.12.

With Docker Compose (the panel on port 5180, the server on port 8020):

```bash
./run.sh          # same as: docker compose up
```

The first run copies `.env.example` to `.env`. Change `JWT_SECRET` before you publish the panel anywhere.

Demo accounts (from `.env.example`):

| Email | Password | Role |
|-------|----------|------|
| admin@example.com | admin123 | admin |
| user@example.com | user123 | user |

Only administrators see «Creador» and can save for the organization.

## How to create a module

**1. Create the module.** Use a short id: lowercase letters, digits and hyphens, 2 to 31 characters, starting with a
letter.

```bash
scripts/new-module.sh stock        # scripts/new-module.sh --help explains the rules
```

The script creates these files:

- `modules/stock/module.json`: id, name, description, version, category and kind.
- `apps/web/src/modules/stock/manifest.ts`: the module and its block `stock.main`.
- `apps/web/src/modules/stock/StockBlock.tsx`: the block, a text from the translations.

It also adds `stock` to `MODULES` in `apps/web/src/modules/index.ts` and adds its texts to
`apps/web/src/locales/es.json` and `en.json`. The script refuses to run when the module already exists.

**2. Check it.**

```bash
cd apps/web && npm run typecheck && npm test
```

Then run `./run.sh dev`. The module appears in Configuración › Módulos, and its block appears in «+ Añadir bloque».

**3. Change the block.** Edit `StockBlock.tsx`. The block gets its options (⚙) in the `settings` prop.

**4. Add an option (⚙) to the block.** In `manifest.ts`, declare the option and list it in the block:

```ts
import type { OptionSpec } from '../../core/settingsSchema';

const LIMIT_OPTION: OptionSpec = {
  key: 'limit',
  type: 'number',          // text, number, bool or select
  label: 'stock.blocks.main.settings.limit.label',
  help: 'stock.blocks.main.settings.limit.help',
  default: 5,
  min: 1,
  max: 20,
};

// inside the block, next to id and Component:
//   options: [LIMIT_OPTION],
```

The block reads the value with `settings?.["limit"]`. Add the two keys to `es.json` and `en.json`, under the block's
path:

```json
"stock": { "blocks": { "main": { "settings": { "limit": { "label": "Rows", "help": "How many rows to show." } } } } }
```

Nothing checks these keys yet. A missing key shows the key itself on screen.

**5. Make a block that can be a background.** Any block on a screen can become a background: ⚙ › «Usar como fondo».
Blocks placed on top then go in nine positions over it. For the background to fill its space:

- Give the block's root element `w-full h-full`, as the image block does (`apps/web/src/modules/image/ImageBlock.tsx`).
- Set `minHeight: 'm'` in the block's manifest, so the background is never too small.

**6. Add a fixed page.** Pages are screens of their own, with a route and an entry in the menu. Add them to the manifest
(see `apps/web/src/modules/notes/manifest.ts`):

```ts
pages: [
  { id: 'stock', path: '/stock', title: 'stock.title', icon: 'stock', Component: StockPage },
],
```

Then:

- Add `stock.title` to `es.json` and `en.json`.
- Set `kind` in `module.json`: `"fixed"` for a module with only pages, `"both"` for blocks and pages, `"blocks"` for
  blocks only. The kind follows what the manifest declares.

**7. Add a server route.** Create `apps/server/stock.py`:

```python
from fastapi import APIRouter, Depends, HTTPException, status

from auth import get_current_user

router = APIRouter(tags=["stock"])


@router.get("/api/stock")
def stock(user=Depends(get_current_user)):
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")
    return [{"label": "m1", "value": 45}]
```

Register it in `apps/server/main.py`, with the other routers:

```python
from stock import router as stock_router
app.include_router(stock_router)
```

Routes that need a signed-in user use `Depends(get_current_user)` and answer 401 without a session, as
`apps/server/notes.py` does. The panel calls the route with `apiFetch` from `apps/web/src/api.ts`, as
`apps/web/src/modules/chart/samples.ts` does.

## HTML blocks

An administrator creates an HTML block at `/creator` (Creador) and gives it a name. Every signed-in user sees it in
«+ Añadir bloque», in the group «Mis bloques». A block is one HTML page of up to 64 KB.

- **Sandbox.** The block runs in a frame with `sandbox="allow-scripts"` and a Content-Security-Policy of
  `default-src 'none'`. It has no network access, no storage and no session. Use inline scripts and styles only.
- **Declared data.** To read data, the block declares its sources in the `<head>`:

  ```html
  <meta name="tessera-reads" content="samples,notes">
  ```

  `samples` is the example sales series. `notes` gives the signed-in user's own notes.
- **Asking for data.** The block sends a request to its parent with `postMessage`, and the answer comes back as a
  `message` event:

  ```js
  parent.postMessage({ type: "tessera:read", source: "samples", id: 1 }, "*");

  window.addEventListener("message", function (event) {
    var reply = event.data;
    if (reply.type === "tessera:reply" && reply.id === 1) {
      // reply.rows is [{ label, value }], or reply.error says why it failed
    }
  });
  ```

  A source the block did not declare gets an error. A block can make 60 requests per minute.

The example block in `apps/web/src/core/htmlBlocks.ts` (`EXAMPLE_BLOCK`) draws the sales sample as bars.

## Project structure

```
apps/server/       FastAPI: auth, UI state, sample data, notes, HTML blocks (tests in tests/)
apps/web/          panel: Vite + React 18 + TypeScript (strict)
  src/core/        pure logic, no React (tested with node:test)
  src/modules/     the modules' code; index.ts lists MODULES
  src/pages/       login, home, settings, creator
  tests/           panel tests (node:test)
modules/<id>/      module.json of each module
scripts/           new-module.sh
docs/              plan and backlog
run.sh             start with Docker (default) or without Docker (dev)
docker-compose.yml, .env.example, LICENSE, AGENTS.md
```

For how the code is organized, see `AGENTS.md` and `docs/plans/tessera.md`.

## Tests

```bash
cd apps/web && npm run typecheck && npm run build && npm test     # panel
cd apps/server && .venv/bin/python -m pytest -q                    # server
```

The server tests need its virtual environment: `./run.sh dev` creates it, or create it by hand with
`python3.12 -m venv .venv && .venv/bin/pip install -r requirements.txt` inside `apps/server`.

## License

MIT. See `LICENSE`.
