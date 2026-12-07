"""HTML blocks: rules (size, markup, declared reads) and the routes (who may read and write).

Each test gets a fresh database (DATA_DIR points at a temporary directory). The signed-in
user comes from the X-Test-User and X-Test-Role headers, so one test can act as an
administrator and as a user against the same database.
"""

import pytest
from fastapi import HTTPException, Request
from fastapi.testclient import TestClient

import main
from html_block_rules import MAX_BYTES, RuleError, parse_block

USER_HEADER = "X-Test-User"
ROLE_HEADER = "X-Test-Role"
PAGE = "<!doctype html><html><head>{meta}</head><body>Hola</body></html>"


def reads_meta(content: str) -> str:
    return f'<meta name="tessera-reads" content="{content}">'


def fake_user(request: Request) -> dict:
    """Stands in for get_current_user: the headers are the session."""
    email = request.headers.get(USER_HEADER)
    if email is None:
        raise HTTPException(status_code=401, detail="session")
    return {"email": email, "role": request.headers.get(ROLE_HEADER, "user")}


@pytest.fixture(autouse=True)
def fresh_database(monkeypatch, tmp_path):
    monkeypatch.setenv("DATA_DIR", str(tmp_path))
    main.app.dependency_overrides[main.get_current_user] = fake_user
    yield
    main.app.dependency_overrides.pop(main.get_current_user, None)


def client_for(email: str | None = None, role: str = "user") -> TestClient:
    client = TestClient(main.app)
    if email is not None:
        client.headers[USER_HEADER] = email
        client.headers[ROLE_HEADER] = role
    return client


def admin() -> TestClient:
    return client_for("admin@example.test", "admin")


def user() -> TestClient:
    return client_for("user@example.test", "user")


def body(name="Bloque de prueba", html=None):
    return {"name": name, "html": html if html is not None else PAGE.format(meta=reads_meta("samples"))}


# --- rules -------------------------------------------------------------------

def test_rules_accept_a_block_without_reads():
    assert parse_block(PAGE.format(meta="")) == {"reads": []}


def test_rules_read_the_declared_sources_in_order():
    assert parse_block(PAGE.format(meta=reads_meta("notes,samples"))) == {"reads": ["notes", "samples"]}
    assert parse_block(PAGE.format(meta=reads_meta("samples notes"))) == {"reads": ["samples", "notes"]}


@pytest.mark.parametrize(
    "html, code",
    [
        ("", "empty"),
        ("   \n  ", "empty"),
        (PAGE.format(meta="") + "\x00", "nul"),
        ("x" * (MAX_BYTES + 1), "too_big"),
        (PAGE.format(meta=reads_meta("devices")), "reads_unknown_source"),
        (PAGE.format(meta=reads_meta("samples,samples")), "reads_duplicate"),
        (PAGE.format(meta=reads_meta("samples") + reads_meta("notes")), "reads_repeated_tag"),
    ],
)
def test_rules_refuse_with_a_code(html, code):
    with pytest.raises(RuleError) as info:
        parse_block(html)
    assert str(info.value) == code


def test_rules_accept_exactly_the_size_limit():
    head = PAGE.format(meta="")
    html = head + " " * (MAX_BYTES - len(head.encode("utf-8")))
    assert len(html.encode("utf-8")) == MAX_BYTES
    assert parse_block(html) == {"reads": []}


def test_comments_do_not_declare_reads():
    html = "<!-- " + reads_meta("notes") + " --><p>hola</p>"
    assert parse_block(html) == {"reads": []}


# --- routes ------------------------------------------------------------------

def test_requires_a_session():
    client = client_for(None)
    assert client.get("/api/html-blocks").status_code == 401
    assert client.post("/api/html-blocks", json=body()).status_code == 401
    assert client.put("/api/html-blocks/1", json=body()).status_code == 401
    assert client.delete("/api/html-blocks/1").status_code == 401


def test_a_user_cannot_write_but_can_read():
    created = admin().post("/api/html-blocks", json=body()).json()
    assert user().post("/api/html-blocks", json=body()).status_code == 403
    assert user().put(f"/api/html-blocks/{created['id']}", json=body("Otro")).status_code == 403
    assert user().delete(f"/api/html-blocks/{created['id']}").status_code == 403
    listed = user().get("/api/html-blocks")
    assert listed.status_code == 200
    assert [item["name"] for item in listed.json()] == ["Bloque de prueba"]


def test_403_detail_is_a_code():
    response = user().post("/api/html-blocks", json=body())
    assert response.json() == {"detail": "admin_only"}


def test_admin_creates_lists_edits_and_deletes():
    created = admin().post("/api/html-blocks", json=body("  Ventas  "))
    assert created.status_code == 201, created.text
    block = created.json()
    assert block["name"] == "Ventas"
    assert block["reads"] == ["samples"]
    assert block["html"] == body()["html"]
    assert set(block) == {"id", "name", "html", "reads"}

    assert [b["id"] for b in user().get("/api/html-blocks").json()] == [block["id"]]

    edited = admin().put(f"/api/html-blocks/{block['id']}", json=body("Notas", PAGE.format(meta=reads_meta("notes"))))
    assert edited.status_code == 200, edited.text
    assert edited.json()["name"] == "Notas"
    assert edited.json()["reads"] == ["notes"]

    assert admin().delete(f"/api/html-blocks/{block['id']}").status_code == 204
    assert user().get("/api/html-blocks").json() == []


def test_unknown_block_is_404():
    assert admin().put("/api/html-blocks/99", json=body()).status_code == 404
    assert admin().delete("/api/html-blocks/99").status_code == 404
    assert admin().put("/api/html-blocks/99", json=body()).json() == {"detail": "not_found"}


@pytest.mark.parametrize(
    "payload, code",
    [
        (body(name="   "), "name_length"),
        (body(name="x" * 61), "name_length"),
        (body(html=""), "empty"),
        (body(html=PAGE.format(meta=reads_meta("devices"))), "reads_unknown_source"),
        (body(html="x" * (MAX_BYTES + 1)), "too_big"),
    ],
)
def test_invalid_blocks_are_422_with_a_code(payload, code):
    response = admin().post("/api/html-blocks", json=payload)
    assert response.status_code == 422, response.text
    assert response.json() == {"detail": code}
    assert user().get("/api/html-blocks").json() == []


def test_a_name_of_60_characters_is_accepted():
    assert admin().post("/api/html-blocks", json=body(name="x" * 60)).status_code == 201


def test_a_rejected_edit_keeps_the_old_block():
    block = admin().post("/api/html-blocks", json=body("Original")).json()
    bad = admin().put(f"/api/html-blocks/{block['id']}", json=body("Cambio", ""))
    assert bad.status_code == 422
    listed = user().get("/api/html-blocks").json()
    assert listed[0]["name"] == "Original"
    assert listed[0]["html"] == body()["html"]
