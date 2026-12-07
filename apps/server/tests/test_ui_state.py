"""Shared UI state tests: in-memory SQLite file per test, real TestClient requests.

Each test gets a fresh database (DATA_DIR points at a temp directory) and a
signed-in user (administrator or ordinary user), so tests never clash.
"""

import json
import os
import tempfile

from fastapi.testclient import TestClient

import main


def client_for(role: str | None = None) -> TestClient:
    """A TestClient whose signed-in user has the given role (None = no session)."""
    os.environ["DATA_DIR"] = tempfile.mkdtemp(prefix="tessera-ui-state-")
    if role is None:
        main.app.dependency_overrides.pop(main.get_current_user, None)
    else:
        main.app.dependency_overrides[main.get_current_user] = lambda: {
            "email": f"{role}@example.test",
            "role": role,
        }
    return TestClient(main.app)


def put(client: TestClient, key: str, value: str, revision: int):
    return client.put(f"/api/ui/state/{key}", json={"value": value, "revision": revision})


def test_read_empty_as_admin():
    client = client_for("admin")
    response = client.get("/api/ui/state")
    assert response.status_code == 200
    assert response.json() == {"items": {}, "can_edit": True}


def test_read_empty_as_user():
    client = client_for("user")
    response = client.get("/api/ui/state")
    assert response.status_code == 200
    assert response.json() == {"items": {}, "can_edit": False}


def test_read_without_session_is_refused():
    client = client_for(None)
    assert client.get("/api/ui/state").status_code == 401


def test_admin_saves_and_member_reads():
    client = client_for("admin")
    saved = put(client, "modules", '{"hello": true}', 0)
    assert saved.status_code == 200, saved.text
    assert saved.json() == {"value": '{"hello": true}', "revision": 1}

    got = client.get("/api/ui/state").json()
    assert got["items"]["modules"]["value"] == '{"hello": true}'
    assert got["items"]["modules"]["revision"] == 1
    assert got["can_edit"] is True


def test_user_cannot_write():
    client = client_for("user")
    assert put(client, "modules", '{}', 0).status_code == 403


def test_stale_revision_conflicts():
    client = client_for("admin")
    assert put(client, "options:voz", '{"demo": true}', 0).status_code == 200  # revision 1
    assert put(client, "options:voz", '{"demo": false}', 0).status_code == 409  # stale
    assert put(client, "options:voz", '{"demo": false}', 5).status_code == 409  # never was 5
    assert put(client, "options:voz", '{"demo": false}', 1).status_code == 200  # revision 2


def test_invalid_key_is_refused():
    client = client_for("admin")
    assert put(client, "layout", '{}', 0).status_code == 422
    assert put(client, "options:Bad_Id", '{}', 0).status_code == 422
    assert put(client, "screen:Bad Id", '[]', 0).status_code == 422


def test_bad_value_is_refused():
    client = client_for("admin")
    assert put(client, "options:voz", "not json", 0).status_code == 422
    assert put(client, "screen:home", '{"block": "x"}', 0).status_code == 422  # not a list
    assert put(client, "screen:home", '[{"span": 1}]', 1).status_code == 422  # no block id
    assert put(client, "screen:home", json.dumps([{"block": "b"}] * 61), 1).status_code == 422  # too many blocks
    assert put(client, "menu", '[]', 1).status_code == 422  # not an object
    assert put(client, "menu", '{"mapa": true}', 1).status_code == 422  # no leading "/"
    assert put(client, "menu", json.dumps({"/a": "yes"}), 1).status_code == 422  # not a boolean
    assert put(client, "pages", '[]', 1).status_code == 422  # not an object
    assert put(client, "pages", '{"extra": []}', 1).status_code == 422  # unknown key


def test_valid_keys_are_accepted():
    client = client_for("admin")
    assert put(client, "modules", '{"hello": true}', 0).status_code == 200
    assert put(client, "menu", '{"/home": true}', 0).status_code == 200
    assert put(client, "pages", '{"created": [], "removed": []}', 0).status_code == 200
    assert put(client, "options:voz", '{"demo": true}', 0).status_code == 200
    assert put(client, "screen:home", '[]', 0).status_code == 200
