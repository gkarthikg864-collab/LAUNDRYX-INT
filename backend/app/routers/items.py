"""Garment inventory and QR tag verification endpoints."""

import json
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException

from app.database import db_session
from app.models.schemas import ItemVerifyPayload
from app.services.auth_service import get_current_user, require_roles, utc_now_iso
from app.services.workflow_service import create_notification

router = APIRouter(prefix="/items", tags=["Inventory & Tagging"])


def _format_item(row) -> dict:
    d = dict(row)
    try:
        d["item_history"] = json.loads(d["item_history"])
    except Exception:
        d["item_history"] = []
    return d


@router.get("")
def list_items(
    status_filter: Optional[str] = None,
    batch_id: Optional[str] = None,
    search: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        clauses = ["1=1"]
        params: list = []
        if current_user["role"] == "student":
            clauses.append("student_user_id = ?")
            params.append(current_user["id"])
        if status_filter and status_filter != "ALL":
            clauses.append("verification_status = ?")
            params.append(status_filter)
        if batch_id and batch_id != "ALL":
            clauses.append("batch_id = ?")
            params.append(batch_id)
        if search:
            q = f"%{search.strip()}%"
            clauses.append(
                "(id LIKE ? OR tag_code LIKE ? OR request_id LIKE ? OR student_name LIKE ? OR item_name LIKE ?)"
            )
            params.extend([q, q, q, q, q])

        rows = conn.execute(
            f"SELECT * FROM laundry_items WHERE {' AND '.join(clauses)} ORDER BY updated_at DESC",
            params,
        ).fetchall()
        return {"items": [_format_item(r) for r in rows]}


@router.get("/scan/{tag_code}")
def scan_item_tag(tag_code: str, current_user: dict = Depends(get_current_user)):
    with db_session() as conn:
        row = conn.execute(
            "SELECT * FROM laundry_items WHERE UPPER(tag_code) = UPPER(?) OR UPPER(id) = UPPER(?)",
            (tag_code.strip(), tag_code.strip()),
        ).fetchone()
        if not row:
            raise HTTPException(
                status_code=404, detail=f"No garment found with tag or ID '{tag_code}'."
            )
        if (
            current_user["role"] == "student"
            and row["student_user_id"] != current_user["id"]
        ):
            raise HTTPException(
                status_code=403, detail="Not authorized to view another student's tag."
            )
        return _format_item(row)


@router.put("/{item_id}/verify")
def verify_item(
    item_id: str,
    payload: ItemVerifyPayload,
    current_user: dict = Depends(require_roles("staff", "admin")),
):
    with db_session() as conn:
        row = conn.execute(
            "SELECT * FROM laundry_items WHERE id = ?", (item_id,)
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail=f"Item {item_id} not found")

        now = utc_now_iso()
        history = json.loads(row["item_history"] or "[]")
        history.append(
            {
                "timestamp": now,
                "event": (
                    f"Tag verified: {payload.verification_status} "
                    f"({payload.verified_quantity}/{row['quantity']} pcs). {payload.condition_notes}".strip()
                ),
                "actor": current_user["name"],
            }
        )

        conn.execute(
            """
            UPDATE laundry_items
            SET verified_quantity = ?, verification_status = ?, condition_notes = ?,
                item_history = ?, updated_at = ?
            WHERE id = ?
            """,
            (
                payload.verified_quantity,
                payload.verification_status,
                payload.condition_notes.strip(),
                json.dumps(history),
                now,
                item_id,
            ),
        )

        req_id = row["request_id"]
        if payload.verification_status == "Missing":
            conn.execute(
                "UPDATE laundry_requests SET has_missing_items = 1, updated_at = ? WHERE id = ?",
                (now, req_id),
            )
            create_notification(
                conn,
                title=f"Missing Item Flagged · {req_id}",
                message=f"Item {row['item_name']} ({row['tag_code']}) was marked Missing during tag inspection.",
                category="complaint",
                related_id=req_id,
                user_id=row["student_user_id"],
            )
        elif payload.verification_status == "Damaged":
            conn.execute(
                "UPDATE laundry_requests SET has_damaged_items = 1, updated_at = ? WHERE id = ?",
                (now, req_id),
            )

        # Recalculate verified_count on the parent request
        tot = conn.execute(
            "SELECT COALESCE(SUM(verified_quantity), 0) AS vsum FROM laundry_items WHERE request_id = ?",
            (req_id,),
        ).fetchone()["vsum"]
        conn.execute(
            "UPDATE laundry_requests SET verified_count = ?, updated_at = ? WHERE id = ?",
            (tot, now, req_id),
        )

        updated = conn.execute(
            "SELECT * FROM laundry_items WHERE id = ?", (item_id,)
        ).fetchone()
        return _format_item(updated)
