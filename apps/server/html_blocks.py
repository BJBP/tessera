"""HTML blocks of the organization: every signed-in user reads them, only administrators write them.

GET    /api/html-blocks        lists the blocks: [{"id", "name", "html", "reads"}]
POST   /api/html-blocks        creates a block (administrators only), answers 201
PUT    /api/html-blocks/{id}   changes a block (administrators only)
DELETE /api/html-blocks/{id}   deletes a block (administrators only), answers 204

Errors: 401 without a session, 403 for a user who is not an administrator, 404 for an
unknown block, 422 when the name or the HTML breaks a rule. The 403, 404 and 422 details
are codes (see html_block_rules.py), so the panel can translate them.
"""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from auth import get_current_user
from db import connect
from html_block_rules import RuleError, parse_block

router = APIRouter(prefix="/api/html-blocks", tags=["HTML blocks"])

MAX_NAME = 60


class BlockIn(BaseModel):
    name: str = ""
    html: str = ""


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _require_session(user: dict | None) -> dict:
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="session")
    return user


def _require_admin(user: dict | None) -> None:
    if _require_session(user).get("role") != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="admin_only")


def _checked(body: BlockIn) -> tuple[str, dict]:
    """The trimmed name and the parsed HTML, or 422 with the code of the rule that failed."""
    name = body.name.strip()
    if not 1 <= len(name) <= MAX_NAME:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="name_length")
    try:
        return name, parse_block(body.html)
    except RuleError as error:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(error)) from None


def _item(row) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "html": row["html"],
        "reads": parse_block(row["html"])["reads"],
    }


def _row(conn, block_id: int):
    row = conn.execute("SELECT id, name, html FROM html_blocks WHERE id = ?", (block_id,)).fetchone()
    if row is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="not_found")
    return row


@router.get("")
def list_blocks(user=Depends(get_current_user)):
    _require_session(user)
    conn = connect()
    try:
        rows = conn.execute("SELECT id, name, html FROM html_blocks ORDER BY id").fetchall()
    finally:
        conn.close()
    return [_item(row) for row in rows]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_block(body: BlockIn, user=Depends(get_current_user)):
    _require_admin(user)
    name, _parsed = _checked(body)
    now = _now()
    conn = connect()
    try:
        cursor = conn.execute(
            "INSERT INTO html_blocks (name, html, created_at, updated_at) VALUES (?, ?, ?, ?)",
            (name, body.html, now, now),
        )
        conn.commit()
        row = _row(conn, cursor.lastrowid)
    finally:
        conn.close()
    return _item(row)


@router.put("/{block_id}")
def update_block(block_id: int, body: BlockIn, user=Depends(get_current_user)):
    _require_admin(user)
    name, _parsed = _checked(body)
    conn = connect()
    try:
        _row(conn, block_id)
        conn.execute(
            "UPDATE html_blocks SET name = ?, html = ?, updated_at = ? WHERE id = ?",
            (name, body.html, _now(), block_id),
        )
        conn.commit()
        row = _row(conn, block_id)
    finally:
        conn.close()
    return _item(row)


@router.delete("/{block_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_block(block_id: int, user=Depends(get_current_user)):
    _require_admin(user)
    conn = connect()
    try:
        _row(conn, block_id)
        conn.execute("DELETE FROM html_blocks WHERE id = ?", (block_id,))
        conn.commit()
    finally:
        conn.close()
    return None
