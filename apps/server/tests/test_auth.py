"""Authentication tests for the Tessera server."""

import os

from fastapi.testclient import TestClient

# El servidor lee CORS_ORIGINS al importarse, por lo que se fija antes de
# importar `main`.
os.environ.setdefault("CORS_ORIGINS", "http://localhost:5180")

from main import app

client = TestClient(app)


def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_login_admin():
    response = client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "admin123"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["role"] == "admin"
    assert data["email"] == "admin@example.com"
    assert data["access_token"] is not None


def test_login_user():
    response = client.post(
        "/api/auth/login",
        json={"email": "user@example.com", "password": "user123"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["role"] == "user"
    assert data["email"] == "user@example.com"


def test_login_wrong_password():
    response = client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "wrong"},
    )
    assert response.status_code == 401


def test_login_unknown_email():
    response = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": "whatever"},
    )
    assert response.status_code == 401


def test_me_with_token():
    login = client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "admin123"},
    )
    token = login.json()["access_token"]
    response = client.get(
        "/api/auth/me", headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 200
    assert response.json() == {"email": "admin@example.com", "role": "admin"}


def test_me_without_token():
    response = client.get("/api/auth/me")
    assert response.status_code == 401


def test_cors_allows_configured_origin():
    origin = os.getenv("CORS_ORIGINS", "http://localhost:5180").split(",")[0].strip()
    response = client.options(
        "/api/health",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == origin
