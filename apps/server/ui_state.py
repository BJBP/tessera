"""Shared UI state of the single organization.

GET /api/ui/state  ->  {"items": {key: {"value", "revision"}}, "can_edit"}
    Any signed-in user can read; ``can_edit`` is true only for administrators.
PUT /api/ui/state/{key} {"value", "revision"}  ->  the saved item
    Administrators only (403 otherwise). A stale ``revision`` gets 409 so two
    administrators do not overwrite each other.

Valid keys: ``modules``, ``menu``, ``pages``, ``options:<id>`` and ``screen:<id>``.
``screen:``, ``menu`` and ``pages`` values are validated; anything else must be
JSON within the size limit.
"""

import json
import re
import sqlite3
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import BaseModel, Field

from auth import get_current_user
from db import connect

router = APIRouter(prefix="/api/ui/state", tags=["UI state"])

KEY_PATTERN = re.compile(r"^(modules|menu|pages|options:[a-z0-9-]{1,40}|screen:[a-z0-9.-]{1,40})$")
SCREEN_MAX_BLOCKS = 60
MENU_MAX_ENTRIES = 200
MENU_PATH_MAX = 120
PAGES_MAX = 40
PAGE_ID = re.compile(r"^[a-z0-9-]{1,40}$")
PAGE_ICON = re.compile(r"^[a-z0-9-]{1,40}$")
PAGE_TITLE_MAX = 60
MAX_VALUE_BYTES = 16 * 1024
STALE = "La configuración cambió en otro equipo. Recarga antes de guardar."


def screen_value_problem(value) -> str | None:
    """Why a block screen arrangement is refused, or None. A list of {"block": str, ...}."""
    if not isinstance(value, list):
        return "La distribución de la pantalla debe ser una lista de bloques."
    if len(value) > SCREEN_MAX_BLOCKS:
        return f"Una pantalla admite como mucho {SCREEN_MAX_BLOCKS} bloques."
    for entry in value:
        if not isinstance(entry, dict) or not isinstance(entry.get("block"), str) or not 0 < len(entry["block"]) <= 120:
            return "Cada bloque de la pantalla necesita su identificador (\"block\")."
    return None


def menu_value_problem(value) -> str | None:
    """Why an organization's menu choices are refused, or None. {path: true | false}."""
    if not isinstance(value, dict):
        return "El menú de la organización debe ser un objeto con rutas."
    if len(value) > MENU_MAX_ENTRIES:
        return f"El menú admite como mucho {MENU_MAX_ENTRIES} rutas."
    for path, shown in value.items():
        if not isinstance(path, str) or not path.startswith("/") or len(path) > MENU_PATH_MAX:
            return "Cada ruta del menú debe empezar por \"/\" y medir como mucho 120 caracteres."
        if not isinstance(shown, bool):
            return "El valor de cada ruta del menú debe ser true o false."
    return None


def pages_value_problem(value) -> str | None:
    """Why a `pages` value is refused, or None."""
    if not isinstance(value, dict):
        return "Las pantallas deben ser un objeto."
    if any(key not in ("created", "removed") for key in value):
        return 'Las pantallas solo admiten "created" y "removed".'
    created = value.get("created", [])
    removed = value.get("removed", [])
    if not isinstance(created, list):
        return "Las pantallas creadas deben ser una lista."
    if not isinstance(removed, list):
        return "Las pantallas borradas deben ser una lista."
    if len(created) > PAGES_MAX:
        return f"Se pueden crear como mucho {PAGES_MAX} pantallas."
    if len(removed) > PAGES_MAX:
        return f"Se pueden borrar como mucho {PAGES_MAX} pantallas."
    ids: set[str] = set()
    icons: set[str] = set()
    for page in created:
        if not isinstance(page, dict):
            return "Cada pantalla creada debe ser un objeto."
        pid = page.get("id")
        title = page.get("title")
        icon = page.get("icon")
        if not isinstance(pid, str) or not PAGE_ID.match(pid):
            return "El identificador de cada pantalla debe usar minúsculas, números y guiones."
        if pid in ids:
            return "No puede haber dos pantallas con el mismo identificador."
        if not isinstance(title, str) or not 0 < len(title.strip()) <= PAGE_TITLE_MAX:
            return f"El nombre de cada pantalla debe tener entre 1 y {PAGE_TITLE_MAX} caracteres."
        if not isinstance(icon, str) or not PAGE_ICON.match(icon):
            return "El icono de cada pantalla no es válido."
        if icon in icons:
            return "No puede haber dos pantallas con el mismo icono."
        ids.add(pid)
        icons.add(icon)
    for rid in removed:
        if not isinstance(rid, str) or not PAGE_ID.match(rid):
            return "El identificador de cada pantalla borrada no es válido."
    return None


class StateInput(BaseModel):
    value: str = Field(max_length=MAX_VALUE_BYTES)
    revision: int = Field(ge=0)


def item(row) -> dict:
    return {"value": row["value"], "revision": row["revision"]}


def require_admin(user: dict | None):
    """403 unless the signed-in user is an administrator."""
    if user is None or user.get("role") != "admin":
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "Solo la administración puede cambiar la configuración de la organización.",
        )
    return user


@router.get("")
def get_state(response: Response, user=Depends(get_current_user)):
    response.headers["Cache-Control"] = "no-store"
    conn = connect()
    try:
        rows = conn.execute("SELECT key, value, revision FROM ui_state").fetchall()
    finally:
        conn.close()
    # Only the panel's own keys are exposed.
    return {
        "items": {row["key"]: item(row) for row in rows if KEY_PATTERN.match(row["key"])},
        "can_edit": user is not None and user.get("role") == "admin",
    }


@router.put("/{key}")
def save_state(key: str, req: StateInput, user=Depends(get_current_user)):
    if not KEY_PATTERN.match(key):
        raise HTTPException(422, "Clave de configuración no válida.")
    if len(req.value.encode("utf-8")) > MAX_VALUE_BYTES:
        raise HTTPException(413, "La configuración es demasiado grande.")
    try:
        parsed = json.loads(req.value)
    except ValueError:
        raise HTTPException(422, "La configuración no es JSON válido.") from None
    if key.startswith("screen:") and (problem := screen_value_problem(parsed)):
        raise HTTPException(422, problem)
    if key == "menu" and (problem := menu_value_problem(parsed)):
        raise HTTPException(422, problem)
    if key == "pages" and (problem := pages_value_problem(parsed)):
        raise HTTPException(422, problem)
    require_admin(user)
    now = datetime.now(timezone.utc).isoformat()
    conn = connect()
    try:
        if req.revision == 0:
            try:
                conn.execute(
                    "INSERT INTO ui_state (key, value, revision, updated_at) VALUES (?, ?, 1, ?)",
                    (key, req.value, now),
                )
            except sqlite3.IntegrityError:
                raise HTTPException(409, STALE) from None
        else:
            cursor = conn.execute(
                "UPDATE ui_state SET value = ?, revision = ?, updated_at = ? WHERE key = ? AND revision = ?",
                (req.value, req.revision + 1, now, key, req.revision),
            )
            if cursor.rowcount != 1:
                raise HTTPException(409, STALE)
        conn.commit()
    finally:
        conn.close()
    return {"value": req.value, "revision": req.revision + 1}
