"""Analytics and CSV export endpoints connected to SQLite data."""

from typing import Optional

from fastapi import APIRouter, Depends, Response

from app.database import db_session
from app.services.analytics_service import compute_analytics, export_requests_csv
from app.services.auth_service import get_current_user

router = APIRouter(prefix="/analytics", tags=["Analytics & Reports"])


@router.get("")
def get_analytics(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    hostel_block: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        return compute_analytics(conn, start_date, end_date, hostel_block)


@router.get("/export")
def export_analytics(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    hostel_block: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        csv_text = export_requests_csv(conn, start_date, end_date, hostel_block)
    return Response(
        content=csv_text,
        media_type="text/csv",
        headers={
            "Content-Disposition": 'attachment; filename="laundryx-report.csv"'
        },
    )
