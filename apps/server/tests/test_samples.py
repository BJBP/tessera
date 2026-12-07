"""Example data: GET /api/samples/{series}, fixed 7 points, 404 when missing."""

from fastapi.testclient import TestClient

import main

client = TestClient(main.app)


def test_sales_series():
    got = client.get("/api/samples/sales")
    assert got.status_code == 200, got.text
    points = got.json()
    assert len(points) == 7
    assert points[0] == {"label": "Jan", "value": 45}
    assert points[-1] == {"label": "Jul", "value": 65}
    for point in points:
        assert set(point) == {"label", "value"}
        assert isinstance(point["label"], str) and len(point["label"]) > 0
        assert isinstance(point["value"], (int, float))


def test_visits_series():
    got = client.get("/api/samples/visits")
    assert got.status_code == 200, got.text
    points = got.json()
    assert len(points) == 7
    assert points[0] == {"label": "Jan", "value": 120}
    assert points[-1] == {"label": "Jul", "value": 210}
    for point in points:
        assert set(point) == {"label", "value"}


def test_unknown_series_is_404():
    assert client.get("/api/samples/nope").status_code == 404
    assert client.get("/api/samples/Sales").status_code == 404
