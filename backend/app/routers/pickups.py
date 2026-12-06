"""Pickup & delivery verification and handover confirmation endpoints."""

from fastapi import APIRouter, Depends, HTTPException

from app.database import db_session
from app.models.schemas import PickupVerifyPayload
from app.services.auth_service import get_current_user, require_roles, utc_now_iso
from app.services.workflow_service import advance_request_stage, create_notification

router = APIRouter(prefix="/pickups", tags=["Pickup & Delivery"])


@router.get("")
def list_pickups(current_user: dict = Depends(get_current_user)):
    with db_session() as conn:
        clauses = ["1=1"]
        params: list = []
        if current_user["role"] == "student":
            clauses.append("p.student_user_id = ?")
            params.append(current_user["id"])

        rows = conn.execute(
            f"""
            SELECT p.*, r.clothes_count, r.laundry_category, r.current_stage, r.batch_id, r.qr_token
            FROM pickup_records p
            JOIN laundry_requests r ON r.id = p.request_id
            WHERE {' AND '.join(clauses)}
            ORDER BY p.staff_verified ASC, p.updated_at DESC
            """,
            params,
        ).fetchall()

        records = [
            {
                **dict(r),
                "student_confirmed": bool(r["student_confirmed"]),
                "staff_verified": bool(r["staff_verified"]),
            }
            for r in rows
        ]
        return {"pickups": records}


@router.post("/{request_id}/student-confirm")
def student_confirm_pickup(
    request_id: str,
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        rec = conn.execute(
            "SELECT * FROM pickup_records WHERE request_id = ?", (request_id,)
        ).fetchone()
        if not rec:
            raise HTTPException(
                status_code=404,
                detail=f"Pickup record for request {request_id} is not ready yet.",
            )
        if (
            current_user["role"] == "student"
            and rec["student_user_id"] != current_user["id"]
        ):
            raise HTTPException(
                status_code=403, detail="Cannot confirm pickup for another student."
            )
        now = utc_now_iso()
        conn.execute(
            """
            UPDATE pickup_records
            SET student_confirmed = 1, collected_at = COALESCE(NULLIF(collected_at, ''), ?), updated_at = ?
            WHERE request_id = ?
            """,
            (now, now, request_id),
        )
        req = conn.execute(
            "SELECT current_stage FROM laundry_requests WHERE id = ?", (request_id,)
        ).fetchone()
        if req and req["current_stage"] == "Ready for Pickup":
            advance_request_stage(
                conn=conn,
                request_id=request_id,
                stage="Successfully Collected",
                note="Student confirmed receipt using verification code.",
                actor_name=current_user["name"],
                actor_role=current_user["role"],
            )
        create_notification(
            conn,
            title=f"Student Confirmed Pickup · {request_id}",
            message=f"{rec['student_name']} confirmed receipt of {request_id} (Code {rec['pickup_code']}).",
            category="pickup",
            related_id=request_id,
            target_role="staff",
        )
        updated = conn.execute(
            "SELECT * FROM pickup_records WHERE request_id = ?", (request_id,)
        ).fetchone()
        return {
            **dict(updated),
            "student_confirmed": bool(updated["student_confirmed"]),
            "staff_verified": bool(updated["staff_verified"]),
        }


@router.post("/{request_id}/staff-verify")
def staff_verify_handover(
    request_id: str,
    payload: PickupVerifyPayload,
    current_user: dict = Depends(require_roles("staff", "admin")),
):
    with db_session() as conn:
        rec = conn.execute(
            "SELECT * FROM pickup_records WHERE request_id = ?", (request_id,)
        ).fetchone()
        if not rec:
            raise HTTPException(
                status_code=404, detail=f"Pickup record for {request_id} not found."
            )
        if rec["pickup_code"].strip().upper() != payload.pickup_code.strip().upper():
            raise HTTPException(
                status_code=400,
                detail="Pickup verification code does not match student slip.",
            )
        now = utc_now_iso()
        conn.execute(
            """
            UPDATE pickup_records
            SET staff_verified = 1, student_confirmed = 1, verified_by = ?,
                handover_notes = ?, collected_at = ?, updated_at = ?
            WHERE request_id = ?
            """,
            (
                current_user["name"],
                payload.handover_notes.strip() or "Verified pickup code at desk",
                now,
                now,
                request_id,
            ),
        )
        advance_request_stage(
            conn=conn,
            request_id=request_id,
            stage="Successfully Collected",
            note=f"Staff verified code {rec['pickup_code']} and handed over laundry.",
            actor_name=current_user["name"],
            actor_role=current_user["role"],
        )
        updated = conn.execute(
            "SELECT * FROM pickup_records WHERE request_id = ?", (request_id,)
        ).fetchone()
        return {
            **dict(updated),
            "student_confirmed": bool(updated["student_confirmed"]),
            "staff_verified": bool(updated["staff_verified"]),
        }
