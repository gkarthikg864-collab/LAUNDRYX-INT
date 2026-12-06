"""Admin user directory and staff management endpoints."""

from fastapi import APIRouter, Depends, HTTPException

from app.database import db_session
from app.models.schemas import UserAdminUpdatePayload
from app.services.auth_service import build_user_public, get_current_user, require_roles

router = APIRouter(prefix="/users", tags=["Users & Staff Management"])


@router.get("")
def list_users(current_user: dict = Depends(require_roles("admin", "staff"))):
    with db_session() as conn:
        rows = conn.execute("SELECT * FROM users ORDER BY created_at DESC").fetchall()
        return {"users": [build_user_public(conn, r) for r in rows]}


@router.get("/staff")
def list_staff_roster(current_user: dict = Depends(get_current_user)):
    with db_session() as conn:
        rows = conn.execute(
            """
            SELECT u.id AS user_id, u.name, u.email, u.phone, u.role, u.avatar_initials, u.is_active,
                   s.id AS staff_id, s.employee_code, s.assigned_zone, s.shift, s.designation, s.is_on_duty
            FROM staff s
            JOIN users u ON u.id = s.user_id
            ORDER BY s.id ASC
            """
        ).fetchall()
        roster = []
        for r in rows:
            d = dict(r)
            d["is_active"] = bool(d["is_active"])
            d["is_on_duty"] = bool(d["is_on_duty"])
            batch_cnt = conn.execute(
                "SELECT COUNT(*) AS cnt FROM laundry_batches WHERE assigned_staff_id = ?",
                (d["staff_id"],),
            ).fetchone()["cnt"]
            comp_cnt = conn.execute(
                "SELECT COUNT(*) AS cnt FROM complaints WHERE assigned_staff_id = ?",
                (d["staff_id"],),
            ).fetchone()["cnt"]
            d["active_batches"] = batch_cnt
            d["handled_complaints"] = comp_cnt
            roster.append(d)
        return {"staff": roster}


@router.put("/{user_id}")
def admin_update_user(
    user_id: str,
    payload: UserAdminUpdatePayload,
    current_user: dict = Depends(require_roles("admin")),
):
    with db_session() as conn:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="User not found")

        if payload.is_active is not None:
            conn.execute(
                "UPDATE users SET is_active = ? WHERE id = ?",
                (int(payload.is_active), user_id),
            )
        if payload.role is not None:
            conn.execute(
                "UPDATE users SET role = ? WHERE id = ?", (payload.role, user_id)
            )
        if payload.hostel_block is not None:
            conn.execute(
                "UPDATE students SET hostel_block = ? WHERE user_id = ?",
                (payload.hostel_block, user_id),
            )
        if any(
            v is not None
            for v in (payload.assigned_zone, payload.shift, payload.is_on_duty)
        ):
            conn.execute(
                """
                UPDATE staff
                SET assigned_zone = COALESCE(?, assigned_zone),
                    shift = COALESCE(?, shift),
                    is_on_duty = COALESCE(?, is_on_duty)
                WHERE user_id = ?
                """,
                (
                    payload.assigned_zone,
                    payload.shift,
                    int(payload.is_on_duty) if payload.is_on_duty is not None else None,
                    user_id,
                ),
            )

        updated = conn.execute(
            "SELECT * FROM users WHERE id = ?", (user_id,)
        ).fetchone()
        return build_user_public(conn, updated)
