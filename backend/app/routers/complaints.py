"""Complaints, evidence image uploads, and dispute resolution endpoints."""

import json
from pathlib import Path
import secrets
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile

from app.config import get_settings
from app.database import COMPLAINT_CATEGORIES, COMPLAINT_STATUSES, db_session
from app.models.schemas import ComplaintUpdatePayload
from app.services.auth_service import get_current_user, require_roles, utc_now_iso
from app.services.workflow_service import create_notification, next_prefixed_id

router = APIRouter(prefix="/complaints", tags=["Complaints & Disputes"])

ALLOWED_IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif"}


def _format_complaint(conn, row) -> dict:
    d = dict(row)
    try:
        d["dispute_history"] = json.loads(d["dispute_history"])
    except Exception:
        d["dispute_history"] = []
    req = conn.execute(
        "SELECT hostel_block, room_number, current_stage, batch_id FROM laundry_requests WHERE id = ?",
        (d["request_id"],),
    ).fetchone()
    if req:
        d["hostel_block"] = req["hostel_block"]
        d["room_number"] = req["room_number"]
        d["request_stage"] = req["current_stage"]
        d["batch_id"] = req["batch_id"]
    return d


@router.get("")
def list_complaints(
    status_filter: Optional[str] = None,
    category: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        clauses = ["1=1"]
        params: list = []
        if current_user["role"] == "student":
            clauses.append("student_user_id = ?")
            params.append(current_user["id"])
        if status_filter and status_filter != "ALL":
            if status_filter == "RESOLVED_HISTORY":
                clauses.append("status IN ('Resolved', 'Closed')")
            elif status_filter == "ACTIVE":
                clauses.append("status NOT IN ('Resolved', 'Closed')")
            else:
                clauses.append("status = ?")
                params.append(status_filter)
        if category and category != "ALL":
            clauses.append("category = ?")
            params.append(category)

        rows = conn.execute(
            f"SELECT * FROM complaints WHERE {' AND '.join(clauses)} ORDER BY updated_at DESC",
            params,
        ).fetchall()
        return {
            "complaints": [_format_complaint(conn, r) for r in rows],
            "categories": COMPLAINT_CATEGORIES,
            "statuses": COMPLAINT_STATUSES,
        }


@router.post("", status_code=201)
async def create_complaint(
    request_id: str = Form(...),
    category: str = Form(...),
    description: str = Form(...),
    affected_item_count: int = Form(1),
    evidence_image: Optional[UploadFile] = File(default=None),
    current_user: dict = Depends(get_current_user),
):
    if category not in COMPLAINT_CATEGORIES:
        raise HTTPException(status_code=400, detail=f"Unsupported category: {category}")
    if len(description.strip()) < 5:
        raise HTTPException(
            status_code=400, detail="Please provide a detailed description (min 5 chars)."
        )

    evidence_url = ""
    if evidence_image and evidence_image.filename:
        ext = Path(evidence_image.filename).suffix.lower()
        if ext not in ALLOWED_IMAGE_EXTS:
            raise HTTPException(
                status_code=400,
                detail="Evidence image must be PNG, JPG, JPEG, WEBP, or GIF.",
            )
        upload_dir = get_settings().upload_dir
        upload_dir.mkdir(parents=True, exist_ok=True)
        fname = f"evidence_{secrets.token_hex(8)}{ext}"
        dest = upload_dir / fname
        content = await evidence_image.read()
        if len(content) > 5 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="Image size exceeds 5 MB limit.")
        dest.write_bytes(content)
        evidence_url = f"/uploads/{fname}"

    with db_session() as conn:
        req = conn.execute(
            "SELECT * FROM laundry_requests WHERE id = ?", (request_id.strip(),)
        ).fetchone()
        if not req:
            raise HTTPException(
                status_code=404, detail=f"Laundry request '{request_id}' not found."
            )
        if (
            current_user["role"] == "student"
            and req["student_user_id"] != current_user["id"]
        ):
            raise HTTPException(
                status_code=403,
                detail="You can only file complaints for your own laundry requests.",
            )

        cmp_id = next_prefixed_id(conn, "complaints", "CMP-2026-", pad=3)
        now = utc_now_iso()
        history = [
            {
                "timestamp": now,
                "action": "Complaint Filed",
                "actor": current_user["name"],
                "note": f"{category} ({affected_item_count} item(s)): {description.strip()}",
            }
        ]
        conn.execute(
            """
            INSERT INTO complaints (
                id, request_id, student_user_id, student_name, category, description,
                affected_item_count, evidence_image_url, status, dispute_history,
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Open', ?, ?, ?)
            """,
            (
                cmp_id,
                req["id"],
                req["student_user_id"],
                req["student_name"],
                category,
                description.strip(),
                max(1, affected_item_count),
                evidence_url,
                json.dumps(history),
                now,
                now,
            ),
        )

        if category == "Missing clothes":
            conn.execute(
                "UPDATE laundry_requests SET has_missing_items = 1, updated_at = ? WHERE id = ?",
                (now, req["id"]),
            )
        elif category == "Damaged clothes":
            conn.execute(
                "UPDATE laundry_requests SET has_damaged_items = 1, updated_at = ? WHERE id = ?",
                (now, req["id"]),
            )

        create_notification(
            conn,
            title=f"Complaint Filed · {cmp_id}",
            message=f"{current_user['name']} reported {category} on request {req['id']}.",
            category="complaint",
            related_id=cmp_id,
            target_role="staff",
        )
        create_notification(
            conn,
            title=f"Complaint Registered · {cmp_id}",
            message=f"Your {category} dispute on {req['id']} has been logged for staff review.",
            category="complaint",
            related_id=cmp_id,
            user_id=req["student_user_id"],
        )

        row = conn.execute(
            "SELECT * FROM complaints WHERE id = ?", (cmp_id,)
        ).fetchone()
        return _format_complaint(conn, row)


@router.put("/{complaint_id}")
def update_complaint(
    complaint_id: str,
    payload: ComplaintUpdatePayload,
    current_user: dict = Depends(require_roles("staff", "admin")),
):
    with db_session() as conn:
        row = conn.execute(
            "SELECT * FROM complaints WHERE id = ?", (complaint_id,)
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail=f"Complaint {complaint_id} not found")

        now = utc_now_iso()
        new_status = payload.status or row["status"]
        new_notes = (
            payload.investigation_notes
            if payload.investigation_notes is not None
            else row["investigation_notes"]
        )
        new_res = (
            payload.resolution_details
            if payload.resolution_details is not None
            else row["resolution_details"]
        )
        new_staff = (
            payload.assigned_staff_id
            if payload.assigned_staff_id is not None
            else row["assigned_staff_id"]
        )
        resolved_at = row["resolved_at"]
        if new_status in ("Resolved", "Closed") and not resolved_at:
            resolved_at = now

        history = json.loads(row["dispute_history"] or "[]")
        action_note = (
            payload.note.strip()
            or payload.resolution_details
            or payload.investigation_notes
            or f"Status updated to {new_status}"
        )
        history.append(
            {
                "timestamp": now,
                "action": new_status,
                "actor": current_user["name"],
                "note": action_note,
            }
        )

        conn.execute(
            """
            UPDATE complaints
            SET status = ?, investigation_notes = ?, resolution_details = ?,
                assigned_staff_id = ?, dispute_history = ?, updated_at = ?, resolved_at = ?
            WHERE id = ?
            """,
            (
                new_status,
                new_notes,
                new_res,
                new_staff,
                json.dumps(history),
                now,
                resolved_at,
                complaint_id,
            ),
        )

        create_notification(
            conn,
            title=f"Complaint {new_status} · {complaint_id}",
            message=f"Update on {row['request_id']}: {action_note}",
            category="complaint",
            related_id=complaint_id,
            user_id=row["student_user_id"],
        )

        updated = conn.execute(
            "SELECT * FROM complaints WHERE id = ?", (complaint_id,)
        ).fetchone()
        return _format_complaint(conn, updated)
