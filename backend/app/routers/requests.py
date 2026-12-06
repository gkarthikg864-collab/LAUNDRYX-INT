"""Laundry request CRUD, tracking timeline, stage progression, and issue flags."""

import json
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from app.database import LAUNDRY_STAGES, db_session
from app.models.schemas import (
    ItemIssueFlagPayload,
    LaundryRequestCreate,
    LaundryRequestUpdate,
    StageUpdatePayload,
)
from app.services.auth_service import get_current_user, require_roles, utc_now_iso
from app.services.workflow_service import (
    advance_request_stage,
    create_default_items_for_request,
    create_notification,
    enrich_request,
    generate_pickup_code,
    next_prefixed_id,
    recompute_batch_totals,
    recompute_slot_bookings,
)

router = APIRouter(prefix="/requests", tags=["Laundry Requests"])


@router.get("")
def list_requests(
    scope: str = Query(default="auto", description="'mine', 'all', or 'auto'"),
    stage: Optional[str] = None,
    status_filter: Optional[str] = None,
    search: Optional[str] = None,
    hostel_block: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        clauses = ["1=1"]
        params: list = []

        if current_user["role"] == "student" or scope == "mine":
            clauses.append("student_user_id = ?")
            params.append(current_user["id"])

        if stage and stage != "ALL":
            clauses.append("current_stage = ?")
            params.append(stage)

        if hostel_block and hostel_block != "ALL":
            clauses.append("hostel_block = ?")
            params.append(hostel_block)

        if status_filter == "Pending":
            clauses.append("current_stage IN ('Request Submitted', 'Clothes Collected')")
        elif status_filter == "Processing":
            clauses.append(
                "current_stage IN ('Tagging and Verification', 'Washing', 'Drying', 'Quality Inspection')"
            )
        elif status_filter == "Delayed":
            clauses.append("is_delayed = 1")
        elif status_filter == "Ready":
            clauses.append("current_stage = 'Ready for Pickup'")
        elif status_filter == "Completed":
            clauses.append("current_stage = 'Successfully Collected'")
        elif status_filter == "Disputed":
            clauses.append(
                "id IN (SELECT DISTINCT request_id FROM complaints WHERE status NOT IN ('Resolved', 'Closed'))"
            )

        if search:
            q = f"%{search.strip()}%"
            clauses.append(
                "(id LIKE ? OR student_name LIKE ? OR student_id LIKE ? OR hostel_block LIKE ? OR COALESCE(batch_id, '') LIKE ?)"
            )
            params.extend([q, q, q, q, q])

        rows = conn.execute(
            f"SELECT id FROM laundry_requests WHERE {' AND '.join(clauses)} ORDER BY created_at DESC",
            params,
        ).fetchall()
        return {
            "requests": [enrich_request(conn, r["id"]) for r in rows],
            "stages": LAUNDRY_STAGES,
        }


@router.post("", status_code=201)
def create_request(
    payload: LaundryRequestCreate,
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        slot_id = payload.slot_id
        turnaround = "24 hrs"
        capacity_warning = None

        if slot_id:
            slot = conn.execute(
                "SELECT * FROM schedule_slots WHERE id = ?", (slot_id,)
            ).fetchone()
            if slot:
                if slot["status"] == "Paused":
                    raise HTTPException(
                        status_code=400, detail="Selected schedule slot is paused."
                    )
                if slot["booked_count"] >= slot["max_capacity"]:
                    capacity_warning = (
                        f"Selected slot {slot['day_of_week']} ({slot['slot_label']}) is at peak capacity; request queued with extended turnaround."
                    )
                turnaround = f"{slot['estimated_turnaround_hours']} hrs"
                if slot["is_peak"]:
                    turnaround += " (Peak)"
        elif "Sat" in payload.preferred_slot or "Sun" in payload.preferred_slot:
            turnaround = "36 hrs (Peak)"

        req_id = next_prefixed_id(conn, "laundry_requests", "LX-2026-", pad=4)
        pickup_code = generate_pickup_code()
        now = utc_now_iso()

        conn.execute(
            """
            INSERT INTO laundry_requests (
                id, student_user_id, student_name, student_id, hostel_block,
                room_number, contact_number, laundry_category, clothes_count,
                verified_count, special_instructions, collection_date,
                preferred_slot, slot_id, batch_id, current_stage,
                estimated_turnaround, is_delayed, delay_reason,
                has_missing_items, has_damaged_items, pickup_code, qr_token,
                is_demo, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, NULL, 'Request Submitted', ?, 0, '', 0, 0, ?, ?, 1, ?, ?)
            """,
            (
                req_id,
                current_user["id"],
                payload.student_name.strip(),
                payload.student_id.strip(),
                payload.hostel_block.strip(),
                payload.room_number.strip(),
                payload.contact_number.strip(),
                payload.laundry_category.strip(),
                payload.clothes_count,
                payload.special_instructions.strip(),
                payload.collection_date.strip(),
                payload.preferred_slot.strip(),
                slot_id,
                turnaround,
                pickup_code,
                f"QR-{req_id}",
                now,
                now,
            ),
        )

        conn.execute(
            """
            INSERT INTO status_history (request_id, stage, note, updated_by, updated_by_role, is_delayed, created_at)
            VALUES (?, 'Request Submitted', ?, ?, ?, 0, ?)
            """,
            (
                req_id,
                f"Submitted {payload.clothes_count} items ({payload.laundry_category})",
                current_user["name"],
                current_user["role"],
                now,
            ),
        )

        create_default_items_for_request(
            conn=conn,
            request_id=req_id,
            student_user_id=current_user["id"],
            student_name=payload.student_name.strip(),
            clothes_count=payload.clothes_count,
            laundry_category=payload.laundry_category.strip(),
            items_draft=[item.model_dump() for item in payload.items],
        )

        if slot_id:
            recompute_slot_bookings(conn, slot_id)

        create_notification(
            conn,
            title=f"Request Submitted · {req_id}",
            message=f"Laundry request {req_id} for {payload.clothes_count} items scheduled on {payload.collection_date} ({payload.preferred_slot}).",
            category="request",
            related_id=req_id,
            user_id=current_user["id"],
        )
        create_notification(
            conn,
            title=f"New Request · {req_id}",
            message=f"{payload.student_name} ({payload.hostel_block}, {payload.room_number}) requested collection of {payload.clothes_count} items.",
            category="request",
            related_id=req_id,
            target_role="staff",
        )

        result = enrich_request(conn, req_id)
        if capacity_warning:
            result["capacity_warning"] = capacity_warning
        return result


@router.get("/{request_id}")
def get_request(request_id: str, current_user: dict = Depends(get_current_user)):
    with db_session() as conn:
        req = enrich_request(conn, request_id)
        if (
            current_user["role"] == "student"
            and req["student_user_id"] != current_user["id"]
        ):
            raise HTTPException(
                status_code=403,
                detail="Students can only inspect their own laundry requests.",
            )
        return req


@router.put("/{request_id}")
def update_request(
    request_id: str,
    payload: LaundryRequestUpdate,
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        existing = conn.execute(
            "SELECT * FROM laundry_requests WHERE id = ?", (request_id,)
        ).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Request not found")
        if (
            current_user["role"] == "student"
            and existing["student_user_id"] != current_user["id"]
        ):
            raise HTTPException(status_code=403, detail="Not authorized to edit this request.")
        if (
            current_user["role"] == "student"
            and existing["current_stage"] not in ("Request Submitted", "Clothes Collected")
        ):
            raise HTTPException(
                status_code=400,
                detail="Cannot modify request after tagging and washing has started.",
            )

        conn.execute(
            """
            UPDATE laundry_requests
            SET hostel_block = COALESCE(?, hostel_block),
                room_number = COALESCE(?, room_number),
                contact_number = COALESCE(?, contact_number),
                laundry_category = COALESCE(?, laundry_category),
                clothes_count = COALESCE(?, clothes_count),
                special_instructions = COALESCE(?, special_instructions),
                collection_date = COALESCE(?, collection_date),
                preferred_slot = COALESCE(?, preferred_slot),
                updated_at = ?
            WHERE id = ?
            """,
            (
                payload.hostel_block,
                payload.room_number,
                payload.contact_number,
                payload.laundry_category,
                payload.clothes_count,
                payload.special_instructions,
                payload.collection_date,
                payload.preferred_slot,
                utc_now_iso(),
                request_id,
            ),
        )
        if existing["batch_id"]:
            recompute_batch_totals(conn, existing["batch_id"])
        return enrich_request(conn, request_id)


@router.delete("/{request_id}")
def delete_request(request_id: str, current_user: dict = Depends(get_current_user)):
    with db_session() as conn:
        existing = conn.execute(
            "SELECT * FROM laundry_requests WHERE id = ?", (request_id,)
        ).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Request not found")
        if (
            current_user["role"] == "student"
            and existing["student_user_id"] != current_user["id"]
        ):
            raise HTTPException(status_code=403, detail="Not authorized to cancel this request.")
        if (
            current_user["role"] == "student"
            and existing["current_stage"] != "Request Submitted"
        ):
            raise HTTPException(
                status_code=400,
                detail="Only pending requests in 'Request Submitted' can be cancelled by students.",
            )
        slot_id = existing["slot_id"]
        batch_id = existing["batch_id"]
        conn.execute("DELETE FROM laundry_requests WHERE id = ?", (request_id,))
        if slot_id:
            recompute_slot_bookings(conn, slot_id)
        if batch_id:
            recompute_batch_totals(conn, batch_id)
    return {"message": f"Request {request_id} deleted.", "request_id": request_id}


@router.post("/{request_id}/stage")
def update_request_stage(
    request_id: str,
    payload: StageUpdatePayload,
    current_user: dict = Depends(require_roles("staff", "admin")),
):
    with db_session() as conn:
        return advance_request_stage(
            conn=conn,
            request_id=request_id,
            stage=payload.stage,
            note=payload.note,
            actor_name=current_user["name"],
            actor_role=current_user["role"],
            is_delayed=payload.is_delayed,
            delay_reason=payload.delay_reason,
            verified_count=payload.verified_count,
        )


@router.post("/{request_id}/flag-issue")
def flag_request_issue(
    request_id: str,
    payload: ItemIssueFlagPayload,
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        req = conn.execute(
            "SELECT * FROM laundry_requests WHERE id = ?", (request_id,)
        ).fetchone()
        if not req:
            raise HTTPException(status_code=404, detail="Request not found")
        if (
            current_user["role"] == "student"
            and req["student_user_id"] != current_user["id"]
        ):
            raise HTTPException(status_code=403, detail="Not authorized for this request.")

        now = utc_now_iso()
        if payload.issue_type == "missing":
            conn.execute(
                "UPDATE laundry_requests SET has_missing_items = 1, updated_at = ? WHERE id = ?",
                (now, request_id),
            )
        else:
            conn.execute(
                "UPDATE laundry_requests SET has_damaged_items = 1, updated_at = ? WHERE id = ?",
                (now, request_id),
            )

        if payload.item_id:
            itm = conn.execute(
                "SELECT * FROM laundry_items WHERE id = ? AND request_id = ?",
                (payload.item_id, request_id),
            ).fetchone()
            if itm:
                history = json.loads(itm["item_history"] or "[]")
                new_status = "Missing" if payload.issue_type == "missing" else "Damaged"
                history.append(
                    {
                        "timestamp": now,
                        "event": f"Flagged {new_status}: {payload.description}",
                        "actor": current_user["name"],
                    }
                )
                conn.execute(
                    """
                    UPDATE laundry_items
                    SET verification_status = ?, condition_notes = ?, item_history = ?, updated_at = ?
                    WHERE id = ?
                    """,
                    (new_status, payload.description, json.dumps(history), now, itm["id"]),
                )

        # Automatically create a linked complaint record for complete accountability
        cmp_id = next_prefixed_id(conn, "complaints", "CMP-2026-", pad=3)
        category = "Missing clothes" if payload.issue_type == "missing" else "Damaged clothes"
        history_entry = [
            {
                "timestamp": now,
                "action": "Complaint Filed from Tracker",
                "actor": current_user["name"],
                "note": payload.description,
            }
        ]
        conn.execute(
            """
            INSERT INTO complaints (
                id, request_id, student_user_id, student_name, category, description,
                affected_item_count, evidence_image_url, status, dispute_history,
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, '', 'Open', ?, ?, ?)
            """,
            (
                cmp_id,
                request_id,
                req["student_user_id"],
                req["student_name"],
                category,
                payload.description,
                payload.affected_count,
                json.dumps(history_entry),
                now,
                now,
            ),
        )
        create_notification(
            conn,
            title=f"{category} Flagged · {request_id}",
            message=f"{current_user['name']} reported {payload.affected_count} item(s) under {cmp_id}.",
            category="complaint",
            related_id=cmp_id,
            target_role="staff",
        )
        return {"request": enrich_request(conn, request_id), "complaint_id": cmp_id}
