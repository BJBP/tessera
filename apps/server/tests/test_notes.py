"""Notes of the signed-in user: create, list, edit, delete, 422, 401 without session.

Each test gets a fresh database (DATA_DIR points at a temporary directory). The
signed-in user comes from the X-Test-User header, so two clients in the same test
can act as two different users against the same database.
"""

import pytest
from fastapi import HTTPException, Request
from fastapi.testclient import TestClient

import main

TEST_USER_HEADER = "X-Test-User"


def fake_user(request: Request) -> dict:
    """Stands in for get_current_user: the email in the header is the session."""
    email = request.headers.get(TEST_USER_HEADER)
    if email is None:
        raise HTTPException(status_code=401, detail="Sesión no iniciada.")
    return {"email": email, "role": "user"}


@pytest.fixture(autouse=True)
def fresh_database(monkeypatch, tmp_path):
    monkeypatch.setenv("DATA_DIR", str(tmp_path))
    main.app.dependency_overrides[main.get_current_user] = fake_user
    yield
    main.app.dependency_overrides.pop(main.get_current_user, None)


def client_for(email: str | None = None) -> TestClient:
    """A TestClient signed in as `email` (None = no session)."""
    client = TestClient(main.app)
    if email is not None:
        client.headers[TEST_USER_HEADER] = email
    return client


def test_requires_session():
    client = client_for(None)
    assert client.get("/api/notes").status_code == 401
    assert client.post("/api/notes", json={"text": "una nota"}).status_code == 401
    assert client.put("/api/notes/1", json={"text": "una nota"}).status_code == 401
    assert client.delete("/api/notes/1").status_code == 401


def test_create_list_edit_delete():
    client = client_for("alice@example.test")
    created = client.post("/api/notes", json={"text": "Una nota de prueba."})
    assert created.status_code == 201, created.text
    note = created.json()
    assert note["id"] == 1
    assert note["text"] == "Una nota de prueba."
    assert "created_at" in note and "updated_at" in note

    listed = client.get("/api/notes").json()
    assert len(listed) == 1
    assert listed[0]["id"] == 1
    assert listed[0]["text"] == "Una nota de prueba."

    updated = client.put("/api/notes/1", json={"text": "Nota editada."})
    assert updated.status_code == 200, updated.text
    assert updated.json()["text"] == "Nota editada."
    assert updated.json()["updated_at"] >= updated.json()["created_at"]

    deleted = client.delete("/api/notes/1")
    assert deleted.status_code == 204, deleted.text
    assert client.get("/api/notes").json() == []


def test_text_must_have_1_to_2000_characters():
    client = client_for("alice@example.test")
    assert client.post("/api/notes", json={"text": ""}).status_code == 422  # empty
    assert client.post("/api/notes", json={"text": "x" * 2001}).status_code == 422  # too long
    assert client.post("/api/notes", json={}).status_code == 422  # missing
    ok = client.post("/api/notes", json={"text": "x" * 2000})
    assert ok.status_code == 201, ok.text
    assert client.post("/api/notes", json={"text": "ok"}).status_code == 201


def test_users_only_see_their_own_notes():
    alice = client_for("alice@example.test")
    bob = client_for("bob@example.test")
    alice.post("/api/notes", json={"text": "la nota de alice"})
    bob.post("/api/notes", json={"text": "la nota de bob"})

    mine = alice.get("/api/notes").json()
    assert [note["text"] for note in mine] == ["la nota de alice"]
    his = bob.get("/api/notes").json()
    assert [note["text"] for note in his] == ["la nota de bob"]


def test_edit_or_delete_another_users_note_is_not_found():
    alice = client_for("alice@example.test")
    bob = client_for("bob@example.test")
    note_id = alice.post("/api/notes", json={"text": "la nota de alice"}).json()["id"]

    assert bob.put(f"/api/notes/{note_id}", json={"text": "captada por bob"}).status_code == 404
    assert bob.delete(f"/api/notes/{note_id}").status_code == 404
    # Alice's note is untouched.
    assert alice.get("/api/notes").json()[0]["text"] == "la nota de alice"


def test_unknown_note_is_404():
    client = client_for("alice@example.test")
    assert client.put("/api/notes/999", json={"text": "x"}).status_code == 404
    assert client.delete("/api/notes/999").status_code == 404
