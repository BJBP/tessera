"""Example data for the chart block.

GET /api/samples/{series} -> [{"label", "value"}], 7 fixed points per series.
404 when the series does not exist. No session is required.
"""

from fastapi import APIRouter, HTTPException, status

router = APIRouter(tags=["samples"])

SERIES = {
    "sales": [
        {"label": "Jan", "value": 45},
        {"label": "Feb", "value": 60},
        {"label": "Mar", "value": 35},
        {"label": "Apr", "value": 70},
        {"label": "May", "value": 55},
        {"label": "Jun", "value": 80},
        {"label": "Jul", "value": 65},
    ],
    "visits": [
        {"label": "Jan", "value": 120},
        {"label": "Feb", "value": 150},
        {"label": "Mar", "value": 100},
        {"label": "Apr", "value": 200},
        {"label": "May", "value": 170},
        {"label": "Jun", "value": 240},
        {"label": "Jul", "value": 210},
    ],
}


@router.get("/api/samples/{series}")
def samples(series: str):
    data = SERIES.get(series)
    if data is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Serie de ejemplo no encontrada.",
        )
    return data
