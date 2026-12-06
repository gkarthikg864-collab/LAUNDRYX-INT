"""Notification center endpoints with read/unread states."""

from fastapi import APIRouter, Depends, HTTPException

from app.database import db_session
from app.services.auth_service import get_current_user

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.get("")
def list_notifications(current_user: dict = Depends(get_current_user)):
    with db_session() as conn:
        rows = conn.execute(
            """
            SELECT * FROM notifications
            WHERE user_id = ?
               OR (user_id IS NULL AND (target_role = '' OR target_role = ?))
            ORDER BY created_at DESC
            """,
            (current_user["id"], current_user["role"]),
        ).fetchall()
        items = [{**dict(r), "is_read": bool(r["is_read"])} for r in rows]
        unread_count = sum(1 for item in items if not item["is_read"])
        return {"notifications": items, "unread_count": unread_count}


@router.put("/{notification_id}/read")
def mark_notification_read(
    notification_id: str,
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        row = conn.execute(
            "SELECT * FROM notifications WHERE id = ?", (notification_id,)
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Notification not found")
        conn.execute(
            "UPDATE notifications SET is_read = 1 WHERE id = ?", (notification_id,)
        )
        updated = conn.execute(
            "SELECT * FROM notifications WHERE id = ?", (notification_id,)
        ).fetchone()
        return {**dict(updated), "is_read": bool(updated["is_read"])}


@router.put("/read-all")
def mark_all_notifications_read(current_user: dict = Depends(get_current_user)):
    with db_session() as conn:
        conn.execute(
            """
            UPDATE notifications SET is_read = 1
            WHERE user_id = ?
               OR (user_id IS NULL AND (target_role = '' OR target_role = ?))
            """,
            (current_user["id"], current_user["role"]),
        )
    return {"message": "All notifications marked as read."}
