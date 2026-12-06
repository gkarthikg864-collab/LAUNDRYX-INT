"""Laundry batch management endpoints for staff and admins."""

from fastapi import APIRouter, Depends, HTTPException

from app.database import LAUNDRY_STAGES, db_session
from app.models.schemas import (
    BatchAssignPayload,
    BatchCreatePayload,
    BatchStageUpdatePayload,
)
from app.services.auth_service import get_current_user, require_roles, utc_now_iso
from app.services.workflow_service import (
    advance_request_stage,
    next_prefixed_id,
    recompute_batch_totals,
)

router = APIRouter(prefix="/batches", tags=["Laundry Batches"])


def _enrich_batch(conn, batch_row) -> dict:
    b = dict(batch_row)
    b["is_delayed"] = bool(b["is_delayed"])
    staff_name = ""
    if b["assigned_staff_id"]:
        stf = conn.execute(
            """
            SELECT u.name FROM staff s
            JOIN users u ON u.id = s.user_id
            WHERE s.id = ?
            """,
            (b["assigned_staff_id"],),
        ).fetchone()
        if stf:
            staff_name = stf["name"]
    b["assigned_staff_name"] = staff_name

    reqs = conn.execute(
        """
        SELECT id, student_name, hostel_block, room_number, clothes_count, current_stage, is_delayed
        FROM laundry_requests WHERE batch_id = ? ORDER BY created_at DESC
        """,
        (b["id"],),
    ).fetchall()
    b["requests"] = [{**dict(r), "is_delayed": bool(r["is_delayed"])} for r in reqs]
    return b


@router.get("")
def list_batches(current_user: dict = Depends(get_current_user)):
    with db_session() as conn:
        rows = conn.execute(
            "SELECT * FROM laundry_batches ORDER BY created_at DESC"
        ).fetchall()
        return {"batches": [_enrich_batch(conn, r) for r in rows]}


@router.post("", status_code=201)
def create_batch(
    payload: BatchCreatePayload,
    current_user: dict = Depends(require_roles("staff", "admin")),
):
    with db_session() as conn:
        batch_id = next_prefixed_id(conn, "laundry_batches", "BCH-2026-", pad=3)
        now = utc_now_iso()
        conn.execute(
            """
            INSERT INTO laundry_batches (
                id, batch_name, hostel_block, machine_no, assigned_staff_id, stage,
                capacity_limit, total_requests, total_clothes, is_delayed,
                delay_reason, estimated_completion, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, 'Clothes Collected', ?, 0, 0, 0, '', ?, ?, ?)
            """,
            (
                batch_id,
                payload.batch_name.strip(),
                payload.hostel_block.strip(),
                payload.machine_no.strip(),
                payload.assigned_staff_id,
                payload.capacity_limit,
                payload.estimated_completion.strip(),
                now,
                now,
            ),
        )
        if payload.request_ids:
            for req_id in payload.request_ids:
                conn.execute(
                    "UPDATE laundry_requests SET batch_id = ?, updated_at = ? WHERE id = ?",
                    (batch_id, now, req_id),
                )
                conn.execute(
                    "UPDATE laundry_items SET batch_id = ?, updated_at = ? WHERE request_id = ?",
                    (batch_id, now, req_id),
                )
            recompute_batch_totals(conn, batch_id)
        row = conn.execute(
            "SELECT * FROM laundry_batches WHERE id = ?", (batch_id,)
        ).fetchone()
        return _enrich_batch(conn, row)


@router.post("/{batch_id}/assign")
def assign_requests_to_batch(
    batch_id: str,
    payload: BatchAssignPayload,
    current_user: dict = Depends(require_roles("staff", "admin")),
):
    with db_session() as conn:
        batch = conn.execute(
            "SELECT * FROM laundry_batches WHERE id = ?", (batch_id,)
        ).fetchone()
        if not batch:
            raise HTTPException(status_code=404, detail=f"Batch {batch_id} not found")
        now = utc_now_iso()
        for req_id in payload.request_ids:
            req = conn.execute(
                "SELECT * FROM laundry_requests WHERE id = ?", (req_id,)
            ).fetchone()
            if not req:
                continue
            old_batch = req["batch_id"]
            conn.execute(
                "UPDATE laundry_requests SET batch_id = ?, updated_at = ? WHERE id = ?",
                (batch_id, now, req_id),
            )
            conn.execute(
                "UPDATE laundry_items SET batch_id = ?, updated_at = ? WHERE request_id = ?",
                (batch_id, now, req_id),
            )
            if old_batch and old_batch != batch_id:
                recompute_batch_totals(conn, old_batch)
            if req["current_stage"] == "Request Submitted":
                advance_request_stage(
                    conn=conn,
                    request_id=req_id,
                    stage="Clothes Collected",
                    note=f"Assigned to batch {batch_id} ({batch['machine_no']})",
                    actor_name=current_user["name"],
                    actor_role=current_user["role"],
                )
        recompute_batch_totals(conn, batch_id)
        updated = conn.execute(
            "SELECT * FROM laundry_batches WHERE id = ?", (batch_id,)
        ).fetchone()
        return _enrich_batch(conn, updated)


@router.post("/{batch_id}/stage")
def update_batch_stage(
    batch_id: str,
    payload: BatchStageUpdatePayload,
    current_user: dict = Depends(require_roles("staff", "admin")),
):
    if payload.stage not in LAUNDRY_STAGES:
        raise HTTPException(status_code=400, detail=f"Invalid stage: {payload.stage}")

    with db_session() as conn:
        batch = conn.execute(
            "SELECT * FROM laundry_batches WHERE id = ?", (batch_id,)
        ).fetchone()
        if not batch:
            raise HTTPException(status_code=404, detail=f"Batch {batch_id} not found")

        now = utc_now_iso()
        delayed = (
            int(payload.is_delayed)
            if payload.is_delayed is not None
            else batch["is_delayed"]
        )
        reason = (
            payload.delay_reason
            if payload.delay_reason is not None
            else batch["delay_reason"]
        )
        conn.execute(
            """
            UPDATE laundry_batches
            SET stage = ?, is_delayed = ?, delay_reason = ?, updated_at = ?
            WHERE id = ?
            """,
            (payload.stage, delayed, reason, now, batch_id),
        )

        reqs = conn.execute(
            "SELECT id, current_stage FROM laundry_requests WHERE batch_id = ?",
            (batch_id,),
        ).fetchall()
        for r in reqs:
            if r["current_stage"] != "Successfully Collected":
                advance_request_stage(
                    conn=conn,
                    request_id=r["id"],
                    stage=payload.stage,
                    note=payload.note or f"Batch {batch_id} updated to {payload.stage}",
                    actor_name=current_user["name"],
                    actor_role=current_user["role"],
                    is_delayed=payload.is_delayed,
                    delay_reason=payload.delay_reason,
                )

        updated = conn.execute(
            "SELECT * FROM laundry_batches WHERE id = ?", (batch_id,)
        ).fetchone()
        return _enrich_batch(conn, updated)
