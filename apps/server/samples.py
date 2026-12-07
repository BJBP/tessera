"""Example data for the chart block.

GET /api/samples/{series} -> [{"label", "value"}], 7 fixed points per series.
Labels are neutral keys, "m1" to "m7"; the panel translates them into month names.
404 when the series does not exist. No session is required.
"""

from fastapi import APIRouter, HTTPException, status

router = APIRouter(tags=["samples"])

SERIES = {
    "sales": [
        {"label": "m1", "value": 45},
        {"label": "m2", "value": 60},
        {"label": "m3", "value": 35},
        {"label": "m4", "value": 70},
        {"label": "m5", "value": 55},
        {"label": "m6", "value": 80},
        {"label": "m7", "value": 65},
    ],
    "visits": [
        {"label": "m1", "value": 120},
        {"label": "m2", "value": 150},
        {"label": "m3", "value": 100},
        {"label": "m4", "value": 200},
        {"label": "m5", "value": 170},
        {"label": "m6", "value": 240},
        {"label": "m7", "value": 210},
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
