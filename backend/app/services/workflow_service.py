"""Workflow orchestration services for requests, batches, tracking, and alerts."""

import json
import secrets
import sqlite3
from typing import Optional

from fastapi import HTTPException

from app.database import LAUNDRY_STAGES
from app.services.auth_service import utc_now_iso


def next_prefixed_id(
    conn: sqlite3.Connection, table: str, prefix: str, pad: int = 4
) -> str:
    rows = conn.execute(
        f"SELECT id FROM {table} WHERE id LIKE ?", (f"{prefix}%",)
    ).fetchall()
    max_num = 0
    for row in rows:
        suffix = row["id"].replace(prefix, "", 1)
        if suffix.isdigit():
            max_num = max(max_num, int(suffix))
    return f"{prefix}{max_num + 1:0{pad}d}"


def generate_pickup_code() -> str:
    return f"LX-{1000 + secrets.randbelow(9000)}"


def create_notification(
    conn: sqlite3.Connection,
    title: str,
    message: str,
    category: str,
    related_id: str = "",
    user_id: Optional[str] = None,
    target_role: str = "",
) -> str:
    nid = next_prefixed_id(conn, "notifications", "NTF-", pad=4)
    conn.execute(
        """
        INSERT INTO notifications (id, user_id, target_role, title, message, category, related_id, is_read, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
        """,
        (nid, user_id, target_role, title, message, category, related_id, utc_now_iso()),
    )
    return nid


def recompute_slot_bookings(conn: sqlite3.Connection, slot_id: Optional[str]) -> None:
    if not slot_id:
        return
    slot = conn.execute(
        "SELECT * FROM schedule_slots WHERE id = ?", (slot_id,)
    ).fetchone()
    if not slot:
        return
    active_count = conn.execute(
        """
        SELECT COUNT(*) AS cnt FROM laundry_requests
        WHERE slot_id = ? AND current_stage != 'Successfully Collected'
        """,
        (slot_id,),
    ).fetchone()["cnt"]
    max_cap = slot["max_capacity"]
    if slot["status"] == "Paused":
        new_status = "Paused"
    elif active_count >= max_cap:
        new_status = "Full"
    elif active_count >= max(1, int(max_cap * 0.75)):
        new_status = "Filling Fast"
    else:
        new_status = "Available"

    conn.execute(
        "UPDATE schedule_slots SET booked_count = ?, status = ? WHERE id = ?",
        (active_count, new_status, slot_id),
    )


def recompute_batch_totals(conn: sqlite3.Connection, batch_id: Optional[str]) -> None:
    if not batch_id:
        return
    row = conn.execute(
        """
        SELECT COUNT(*) AS req_cnt, COALESCE(SUM(clothes_count), 0) AS cloth_cnt
        FROM laundry_requests
        WHERE batch_id = ?
        """,
        (batch_id,),
    ).fetchone()
    conn.execute(
        """
        UPDATE laundry_batches
        SET total_requests = ?, total_clothes = ?, updated_at = ?
        WHERE id = ?
        """,
        (row["req_cnt"], row["cloth_cnt"], utc_now_iso(), batch_id),
    )


def sync_pickup_record_for_ready(conn: sqlite3.Connection, req_row: sqlite3.Row) -> None:
    existing = conn.execute(
        "SELECT * FROM pickup_records WHERE request_id = ?", (req_row["id"],)
    ).fetchone()
    now = utc_now_iso()
    if existing:
        conn.execute(
            "UPDATE pickup_records SET updated_at = ? WHERE id = ?",
            (now, existing["id"]),
        )
        return
    pkp_id = next_prefixed_id(conn, "pickup_records", "PKP-", pad=4)
    schedule_str = f"{req_row['collection_date']} · {req_row['preferred_slot']}"
    conn.execute(
        """
        INSERT INTO pickup_records (
            id, request_id, student_user_id, student_name, hostel_block,
            room_number, pickup_code, pickup_schedule, student_confirmed,
            staff_verified, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?)
        """,
        (
            pkp_id,
            req_row["id"],
            req_row["student_user_id"],
            req_row["student_name"],
            req_row["hostel_block"],
            req_row["room_number"],
            req_row["pickup_code"],
            schedule_str,
            now,
        ),
    )


def advance_request_stage(
    conn: sqlite3.Connection,
    request_id: str,
    stage: str,
    note: str,
    actor_name: str,
    actor_role: str,
    is_delayed: Optional[bool] = None,
    delay_reason: Optional[str] = None,
    verified_count: Optional[int] = None,
) -> dict:
    if stage not in LAUNDRY_STAGES:
        raise HTTPException(status_code=400, detail=f"Invalid laundry stage: {stage}")

    req = conn.execute(
        "SELECT * FROM laundry_requests WHERE id = ?", (request_id,)
    ).fetchone()
    if not req:
        raise HTTPException(status_code=404, detail=f"Request {request_id} not found")

    now = utc_now_iso()
    delayed_val = int(is_delayed) if is_delayed is not None else req["is_delayed"]
    reason_val = delay_reason if delay_reason is not None else req["delay_reason"]
    vcount_val = verified_count if verified_count is not None else req["verified_count"]

    conn.execute(
        """
        UPDATE laundry_requests
        SET current_stage = ?, is_delayed = ?, delay_reason = ?, verified_count = ?, updated_at = ?
        WHERE id = ?
        """,
        (stage, delayed_val, reason_val, vcount_val, now, request_id),
    )

    history_note = note or (
        f"Marked delayed: {reason_val}" if delayed_val and reason_val else f"Stage updated to {stage}"
    )
    conn.execute(
        """
        INSERT INTO status_history (request_id, stage, note, updated_by, updated_by_role, is_delayed, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (request_id, stage, history_note, actor_name, actor_role, delayed_val, now),
    )

    if stage == "Ready for Pickup":
        updated_req = conn.execute(
            "SELECT * FROM laundry_requests WHERE id = ?", (request_id,)
        ).fetchone()
        sync_pickup_record_for_ready(conn, updated_req)
        create_notification(
            conn,
            title=f"Ready for Pickup · {request_id}",
            message=f"Your laundry ({req['clothes_count']} items) is folded and ready at {req['hostel_block']} desk. Code: {req['pickup_code']}.",
            category="pickup",
            related_id=request_id,
            user_id=req["student_user_id"],
        )
    elif stage == "Successfully Collected":
        conn.execute(
            """
            UPDATE pickup_records
            SET staff_verified = 1, student_confirmed = 1, collected_at = COALESCE(NULLIF(collected_at, ''), ?), updated_at = ?
            WHERE request_id = ?
            """,
            (now, now, request_id),
        )
        recompute_slot_bookings(conn, req["slot_id"])
        create_notification(
            conn,
            title=f"Handover Complete · {request_id}",
            message=f"Laundry request {request_id} has been successfully collected by {req['student_name']}.",
            category="stage",
            related_id=request_id,
            user_id=req["student_user_id"],
        )
    elif delayed_val:
        create_notification(
            conn,
            title=f"Laundry Delayed · {request_id}",
            message=f"Request {request_id} is delayed at {stage}. {reason_val or 'High weekend volume.'}",
            category="delay",
            related_id=request_id,
            user_id=req["student_user_id"],
        )
    else:
        create_notification(
            conn,
            title=f"{stage} · {request_id}",
            message=f"Request {request_id} progressed to {stage}. {note}".strip(),
            category="stage",
            related_id=request_id,
            user_id=req["student_user_id"],
        )

    if req["batch_id"]:
        recompute_batch_totals(conn, req["batch_id"])

    return enrich_request(conn, request_id)


def create_default_items_for_request(
    conn: sqlite3.Connection,
    request_id: str,
    student_user_id: str,
    student_name: str,
    clothes_count: int,
    laundry_category: str,
    items_draft: list[dict] | None = None,
) -> None:
    now = utc_now_iso()
    drafts = items_draft or []
    if not drafts:
        if "Bedding" in laundry_category:
            drafts = [
                {"item_name": "Hostel Bedsheet", "clothing_category": "Bedding & Linen", "quantity": max(1, clothes_count // 2)},
                {"item_name": "Bath Towels", "clothing_category": "Towels", "quantity": max(1, clothes_count - max(1, clothes_count // 2))},
            ]
        elif "Whites" in laundry_category or "Uniform" in laundry_category:
            drafts = [
                {"item_name": "Formal White Shirts", "clothing_category": "Uniforms / Formals", "quantity": max(1, clothes_count // 2)},
                {"item_name": "Trousers & Collars", "clothing_category": "Bottoms & Denim", "quantity": max(1, clothes_count - max(1, clothes_count // 2))},
            ]
        else:
            q1 = max(1, clothes_count // 2)
            q2 = max(0, clothes_count - q1)
            drafts = [{"item_name": "T-Shirts & Casual Tops", "clothing_category": "Tops & Shirts", "quantity": q1}]
            if q2 > 0:
                drafts.append({"item_name": "Jeans & Track Pants", "clothing_category": "Bottoms & Denim", "quantity": q2})

    for idx, item in enumerate(drafts, start=1):
        itm_id = next_prefixed_id(conn, "laundry_items", "ITM-", pad=4)
        tag_code = f"TAG-{request_id.split('-')[-1]}-{idx:02d}"
        history = [
            {
                "timestamp": now,
                "event": "Garment tag pre-generated on request submission",
                "actor": student_name,
            }
        ]
        conn.execute(
            """
            INSERT INTO laundry_items (
                id, request_id, student_user_id, student_name, batch_id,
                item_name, clothing_category, quantity, verified_quantity,
                verification_status, tag_code, condition_notes, item_history, updated_at
            ) VALUES (?, ?, ?, ?, NULL, ?, ?, ?, 0, 'Pending', ?, '', ?, ?)
            """,
            (
                itm_id,
                request_id,
                student_user_id,
                student_name,
                item["item_name"],
                item["clothing_category"],
                int(item["quantity"]),
                tag_code,
                json.dumps(history),
                now,
            ),
        )


def enrich_request(conn: sqlite3.Connection, request_id: str) -> dict:
    row = conn.execute(
        "SELECT * FROM laundry_requests WHERE id = ?", (request_id,)
    ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail=f"Request {request_id} not found")
    data = dict(row)
    data["is_delayed"] = bool(data["is_delayed"])
    data["has_missing_items"] = bool(data["has_missing_items"])
    data["has_damaged_items"] = bool(data["has_damaged_items"])
    data["is_demo"] = bool(data["is_demo"])

    history_rows = conn.execute(
        "SELECT * FROM status_history WHERE request_id = ? ORDER BY id ASC",
        (request_id,),
    ).fetchall()
    data["status_history"] = [
        {**dict(h), "is_delayed": bool(h["is_delayed"])} for h in history_rows
    ]

    item_rows = conn.execute(
        "SELECT * FROM laundry_items WHERE request_id = ? ORDER BY id ASC",
        (request_id,),
    ).fetchall()
    parsed_items = []
    for item in item_rows:
        d = dict(item)
        try:
            d["item_history"] = json.loads(d["item_history"])
        except Exception:
            d["item_history"] = []
        parsed_items.append(d)
    data["items"] = parsed_items

    pickup = conn.execute(
        "SELECT * FROM pickup_records WHERE request_id = ?", (request_id,)
    ).fetchone()
    data["pickup_record"] = (
        {
            **dict(pickup),
            "student_confirmed": bool(pickup["student_confirmed"]),
            "staff_verified": bool(pickup["staff_verified"]),
        }
        if pickup
        else None
    )

    data["stage_index"] = (
        LAUNDRY_STAGES.index(data["current_stage"])
        if data["current_stage"] in LAUNDRY_STAGES
        else 0
    )
    return data
