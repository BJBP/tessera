#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

if [ ! -f .env ]; then
  cp .env.example .env
fi

command="${1:-}"

case "$command" in
  dev)
    echo "Tessera: arranque sin Docker (servidor + panel)"
    if [ ! -d apps/server/.venv ]; then
      python3 -m venv apps/server/.venv
      apps/server/.venv/bin/pip install --quiet -r apps/server/requirements.txt
    fi
    set -a
    . ./.env
    set +a
    # --reload-dir . watches only the server package (not .venv); watchfiles
    # (in requirements.txt) skips hidden directories such as .venv by default.
    (cd apps/server && .venv/bin/python -m uvicorn main:app --reload --reload-dir . --port "${SERVER_PORT:-8020}") &
    server_pid=$!
    (cd apps/web && npm run dev) &
    web_pid=$!
    wait -n
    kill "$server_pid" "$web_pid" 2>/dev/null || true
    ;;
  *)
    echo "Tessera: arranque con Docker Compose"
    docker compose up
    ;;
esac
