"""Notes of the signed-in user, kept in the same SQLite database as the UI state.

GET    /api/notes        lists the user's notes
POST   /api/notes        creates a note (text: 1 to 2000 characters)
PUT    /api/notes/{id}   edits one of the user's notes
DELETE /api/notes/{id}   deletes one of the user's notes

Any signed-in user reads, creates and deletes their own notes; without a session
every route answers 401.
"""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from auth import get_current_user
from db import connect

router = APIRouter(tags=["notes"])

MAX_TEXT = 2000


class NoteIn(BaseModel):
    text: str = Field(min_length=1, max_length=MAX_TEXT)


class NoteOut(BaseModel):
    id: int
    text: str
    created_at: str
    updated_at: str


_NOTES_SCHEMA = """
CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_email TEXT NOT NULL,
    text TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
)
"""


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _conn():
    conn = connect()
    conn.execute(_NOTES_SCHEMA)
    conn.commit()
    return conn


@router.get("/api/notes", response_model=list[NoteOut])
def list_notes(user=Depends(get_current_user)):
    conn = _conn()
    try:
        rows = conn.execute(
            "SELECT id, text, created_at, updated_at FROM notes WHERE user_email = ? ORDER BY id DESC",
            (user["email"],),
        ).fetchall()
    finally:
        conn.close()
    return [dict(row) for row in rows]


@router.post("/api/notes", response_model=NoteOut, status_code=status.HTTP_201_CREATED)
def create_note(data: NoteIn, user=Depends(get_current_user)):
    now = now_iso()
    conn = _conn()
    try:
        cursor = conn.execute(
            "INSERT INTO notes (user_email, text, created_at, updated_at) VALUES (?, ?, ?, ?)",
            (user["email"], data.text, now, now),
        )
        conn.commit()
        note_id = cursor.lastrowid
    finally:
        conn.close()
    return {"id": note_id, "text": data.text, "created_at": now, "updated_at": now}


@router.put("/api/notes/{note_id}", response_model=NoteOut)
def update_note(note_id: int, data: NoteIn, user=Depends(get_current_user)):
    now = now_iso()
    conn = _conn()
    try:
        cursor = conn.execute(
            "UPDATE notes SET text = ?, updated_at = ? WHERE id = ? AND user_email = ?",
            (data.text, now, note_id, user["email"]),
        )
        conn.commit()
        if cursor.rowcount != 1:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Nota no encontrada.",
            )
    finally:
        conn.close()
    return {"id": note_id, "text": data.text, "created_at": now, "updated_at": now}


@router.delete("/api/notes/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_note(note_id: int, user=Depends(get_current_user)):
    conn = _conn()
    try:
        cursor = conn.execute(
            "DELETE FROM notes WHERE id = ? AND user_email = ?",
            (note_id, user["email"]),
        )
        conn.commit()
        if cursor.rowcount != 1:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Nota no encontrada.",
            )
    finally:
        conn.close()
    return None
