"""Smart weekly schedule slots, capacity alerts, and alternative suggestions."""

from fastapi import APIRouter, Depends, HTTPException

from app.database import db_session
from app.models.schemas import ScheduleSlotUpdatePayload
from app.services.auth_service import get_current_user, require_roles
from app.services.workflow_service import recompute_slot_bookings

router = APIRouter(prefix="/schedules", tags=["Smart Scheduling"])


def _format_slot(row) -> dict:
    d = dict(row)
    d["is_peak"] = bool(d["is_peak"])
    d["remaining_capacity"] = max(0, d["max_capacity"] - d["booked_count"])
    d["utilization_pct"] = round(
        min(100.0, (d["booked_count"] / max(1, d["max_capacity"])) * 100), 1
    )
    return d


@router.get("")
def list_schedule_slots(current_user: dict = Depends(get_current_user)):
    with db_session() as conn:
        rows = conn.execute(
            "SELECT * FROM schedule_slots ORDER BY day_index ASC, id ASC"
        ).fetchall()
        slots = [_format_slot(r) for r in rows]
        alternatives = [
            s
            for s in slots
            if s["status"] == "Available" and s["remaining_capacity"] > 0 and not s["is_peak"]
        ][:3]
        return {"slots": slots, "recommended_alternatives": alternatives}


@router.get("/suggestions")
def suggest_slots(
    preferred_slot_id: str | None = None,
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        rows = conn.execute(
            "SELECT * FROM schedule_slots ORDER BY day_index ASC, id ASC"
        ).fetchall()
        all_slots = [_format_slot(r) for r in rows]
        target = next((s for s in all_slots if s["id"] == preferred_slot_id), None)
        warning = None
        if target and (target["remaining_capacity"] <= 0 or target["is_peak"]):
            if target["remaining_capacity"] <= 0:
                warning = f"{target['day_of_week']} ({target['slot_label']}) has reached maximum capacity ({target['max_capacity']} requests)."
            else:
                warning = f"{target['day_of_week']} ({target['slot_label']}) is a weekend/peak slot (~{target['estimated_turnaround_hours']}h turnaround)."

        alternatives = sorted(
            [
                s
                for s in all_slots
                if s["status"] != "Paused"
                and s["remaining_capacity"] > 0
                and s["id"] != preferred_slot_id
            ],
            key=lambda x: (x["is_peak"], x["utilization_pct"]),
        )[:3]
        return {"warning": warning, "alternatives": alternatives}


@router.put("/{slot_id}")
def update_schedule_slot(
    slot_id: str,
    payload: ScheduleSlotUpdatePayload,
    current_user: dict = Depends(require_roles("staff", "admin")),
):
    with db_session() as conn:
        slot = conn.execute(
            "SELECT * FROM schedule_slots WHERE id = ?", (slot_id,)
        ).fetchone()
        if not slot:
            raise HTTPException(status_code=404, detail=f"Slot {slot_id} not found")

        conn.execute(
            """
            UPDATE schedule_slots
            SET max_capacity = COALESCE(?, max_capacity),
                estimated_turnaround_hours = COALESCE(?, estimated_turnaround_hours),
                is_peak = COALESCE(?, is_peak),
                status = COALESCE(?, status)
            WHERE id = ?
            """,
            (
                payload.max_capacity,
                payload.estimated_turnaround_hours,
                int(payload.is_peak) if payload.is_peak is not None else None,
                payload.status,
                slot_id,
            ),
        )
        recompute_slot_bookings(conn, slot_id)
        updated = conn.execute(
            "SELECT * FROM schedule_slots WHERE id = ?", (slot_id,)
        ).fetchone()
        return _format_slot(updated)
