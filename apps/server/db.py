"""SQLite store for Tessera's shared UI state (one organization, no tenants).

The database file lives in ``DATA_DIR`` (default ``./data``) as ``tessera.db``.
Only the standard library ``sqlite3`` is used. ``DATA_DIR`` is read when a
connection is opened so tests can point it at a temporary directory.
"""

import os
import sqlite3

_SCHEMA = """
CREATE TABLE IF NOT EXISTS ui_state (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    revision INTEGER NOT NULL,
    updated_at TEXT NOT NULL
)
"""

# HTML blocks written by administrators and shared by the whole organization.
_HTML_BLOCKS_SCHEMA = """
CREATE TABLE IF NOT EXISTS html_blocks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    html TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
)
"""


def data_dir() -> str:
    return os.getenv("DATA_DIR", "./data")


def db_path() -> str:
    return os.path.join(data_dir(), "tessera.db")


def connect() -> sqlite3.Connection:
    """Opens (creating if needed) the database and makes sure the table exists."""
    directory = data_dir()
    os.makedirs(directory, exist_ok=True)
    conn = sqlite3.connect(db_path())
    conn.row_factory = sqlite3.Row
    conn.execute(_SCHEMA)
    conn.execute(_HTML_BLOCKS_SCHEMA)
    conn.commit()
    return conn
