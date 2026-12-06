"""SQL-backed analytics and CSV export service for LAUNDRYX."""

import csv
from datetime import datetime
import io
import sqlite3
from typing import Optional

from app.database import COMPLAINT_CATEGORIES, COMPLAINT_STATUSES


def _parse_iso(ts: str) -> Optional[datetime]:
    if not ts:
        return None
    for fmt in ("%Y-%m-%dT%H:%M:%SZ", "%Y-%m-%d %H:%M:%S", "%Y-%m-%d"):
        try:
            return datetime.strptime(ts, fmt)
        except ValueError:
            continue
    return None


def compute_analytics(
    conn: sqlite3.Connection,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    hostel_block: Optional[str] = None,
) -> dict:
    clauses = ["1=1"]
    params: list = []
    if start_date:
        clauses.append("collection_date >= ?")
        params.append(start_date)
    if end_date:
        clauses.append("collection_date <= ?")
        params.append(end_date)
    if hostel_block and hostel_block != "ALL":
        clauses.append("hostel_block = ?")
        params.append(hostel_block)

    where_sql = " AND ".join(clauses)
    req_rows = conn.execute(
        f"SELECT * FROM laundry_requests WHERE {where_sql} ORDER BY collection_date ASC",
        params,
    ).fetchall()

    total_requests = len(req_rows)
    completed_requests = sum(
        1 for r in req_rows if r["current_stage"] == "Successfully Collected"
    )
    ready_requests = sum(1 for r in req_rows if r["current_stage"] == "Ready for Pickup")
    delayed_requests = sum(1 for r in req_rows if r["is_delayed"])
    processing_requests = sum(
        1
        for r in req_rows
        if r["current_stage"] not in ("Successfully Collected", "Ready for Pickup")
    )

    # 1. Daily laundry requests
    daily_map: dict[str, dict] = {}
    for r in req_rows:
        d = r["collection_date"]
        if d not in daily_map:
            daily_map[d] = {"date": d, "requests": 0, "clothes": 0, "delayed": 0}
        daily_map[d]["requests"] += 1
        daily_map[d]["clothes"] += r["clothes_count"]
        if r["is_delayed"]:
            daily_map[d]["delayed"] += 1
    daily_requests = list(daily_map.values())

    # 2. Weekly laundry volume (by day of week from slot or collection_date)
    weekday_order = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    weekly_map = {
        day: {"day": day, "requests": 0, "clothes": 0, "peak": day in ("Sat", "Sun")}
        for day in weekday_order
    }
    for r in req_rows:
        dt = _parse_iso(r["collection_date"])
        day_key = weekday_order[dt.weekday()] if dt else "Mon"
        weekly_map[day_key]["requests"] += 1
        weekly_map[day_key]["clothes"] += r["clothes_count"]
    weekly_volume = list(weekly_map.values())

    # 3. Completed vs pending / status breakdown
    completed_vs_pending = [
        {"name": "Completed", "value": completed_requests, "color": "#35C98B"},
        {"name": "Ready for Pickup", "value": ready_requests, "color": "#35C6E8"},
        {"name": "In Progress", "value": processing_requests, "color": "#80D8EF"},
        {"name": "Delayed", "value": delayed_requests, "color": "#F2B84B"},
    ]

    # 4. Average turnaround time (by category)
    cat_hours: dict[str, list[float]] = {}
    all_turnaround_hours: list[float] = []
    for r in req_rows:
        created_dt = _parse_iso(r["created_at"])
        updated_dt = _parse_iso(r["updated_at"])
        if r["current_stage"] in ("Ready for Pickup", "Successfully Collected") and created_dt and updated_dt:
            hours = max(6.0, round((updated_dt - created_dt).total_seconds() / 3600.0, 1))
        else:
            # Parse expected turnaround if still in progress
            est = r["estimated_turnaround"]
            hours = 36.0 if "36" in est else (18.0 if "18" in est else 24.0)
            if r["is_delayed"]:
                hours += 8.0
        cat = r["laundry_category"]
        cat_hours.setdefault(cat, []).append(hours)
        all_turnaround_hours.append(hours)

    turnaround_by_category = [
        {
            "category": cat,
            "avg_hours": round(sum(vals) / len(vals), 1),
            "sla_target": 24,
        }
        for cat, vals in cat_hours.items()
    ]
    avg_turnaround_hours = (
        round(sum(all_turnaround_hours) / len(all_turnaround_hours), 1)
        if all_turnaround_hours
        else 24.0
    )

    # 5. Delayed laundry batches
    batch_rows = conn.execute("SELECT * FROM laundry_batches ORDER BY id ASC").fetchall()
    delayed_batches = [
        {
            "batch_id": b["id"],
            "batch_name": b["batch_name"],
            "hostel_block": b["hostel_block"],
            "total_clothes": b["total_clothes"],
            "capacity_limit": b["capacity_limit"],
            "utilization_pct": round(
                min(100.0, (b["total_clothes"] / max(1, b["capacity_limit"])) * 100), 1
            ),
            "is_delayed": bool(b["is_delayed"]),
            "stage": b["stage"],
        }
        for b in batch_rows
    ]

    # 6 & 7. Complaints analytics
    comp_clauses = ["1=1"]
    comp_params: list = []
    if req_rows and (start_date or end_date or (hostel_block and hostel_block != "ALL")):
        req_ids = [r["id"] for r in req_rows]
        if req_ids:
            placeholders = ",".join("?" for _ in req_ids)
            comp_clauses.append(f"request_id IN ({placeholders})")
            comp_params.extend(req_ids)
        else:
            comp_clauses.append("1=0")
    comp_rows = conn.execute(
        f"SELECT * FROM complaints WHERE {' AND '.join(comp_clauses)}",
        comp_params,
    ).fetchall()

    cat_counts = {c: 0 for c in COMPLAINT_CATEGORIES}
    status_counts = {s: 0 for s in COMPLAINT_STATUSES}
    for c in comp_rows:
        cat_counts[c["category"]] = cat_counts.get(c["category"], 0) + 1
        status_counts[c["status"]] = status_counts.get(c["status"], 0) + 1

    complaint_categories = [
        {"category": k, "count": v} for k, v in cat_counts.items()
    ]
    complaint_resolution = [
        {"status": k, "count": v} for k, v in status_counts.items()
    ]

    # 8. Capacity utilization across weekly schedule slots
    slot_rows = conn.execute(
        "SELECT * FROM schedule_slots ORDER BY day_index ASC, id ASC"
    ).fetchall()
    capacity_utilization = [
        {
            "slot": f"{s['day_of_week'][:3]} {s['slot_label'].split('-')[0].strip()}",
            "day": s["day_of_week"],
            "booked": s["booked_count"],
            "capacity": s["max_capacity"],
            "utilization_pct": round(
                min(100.0, (s["booked_count"] / max(1, s["max_capacity"])) * 100), 1
            ),
            "is_peak": bool(s["is_peak"]),
        }
        for s in slot_rows
    ]

    total_slots_booked = sum(s["booked_count"] for s in slot_rows)
    total_slots_cap = sum(s["max_capacity"] for s in slot_rows) or 1
    overall_capacity_pct = round((total_slots_booked / total_slots_cap) * 100, 1)

    open_complaints = sum(
        1 for c in comp_rows if c["status"] not in ("Resolved", "Closed")
    )
    resolved_complaints = sum(
        1 for c in comp_rows if c["status"] in ("Resolved", "Closed")
    )

    return {
        "summary": {
            "total_requests": total_requests,
            "completed_requests": completed_requests,
            "ready_requests": ready_requests,
            "processing_requests": processing_requests,
            "delayed_requests": delayed_requests,
            "avg_turnaround_hours": avg_turnaround_hours,
            "open_complaints": open_complaints,
            "resolved_complaints": resolved_complaints,
            "total_complaints": len(comp_rows),
            "overall_capacity_pct": overall_capacity_pct,
            "total_clothes_processed": sum(r["clothes_count"] for r in req_rows),
        },
        "daily_requests": daily_requests,
        "weekly_volume": weekly_volume,
        "completed_vs_pending": completed_vs_pending,
        "turnaround_by_category": turnaround_by_category,
        "delayed_batches": delayed_batches,
        "complaint_categories": complaint_categories,
        "complaint_resolution": complaint_resolution,
        "capacity_utilization": capacity_utilization,
    }


def export_requests_csv(
    conn: sqlite3.Connection,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    hostel_block: Optional[str] = None,
) -> str:
    clauses = ["1=1"]
    params: list = []
    if start_date:
        clauses.append("collection_date >= ?")
        params.append(start_date)
    if end_date:
        clauses.append("collection_date <= ?")
        params.append(end_date)
    if hostel_block and hostel_block != "ALL":
        clauses.append("hostel_block = ?")
        params.append(hostel_block)

    rows = conn.execute(
        f"SELECT * FROM laundry_requests WHERE {' AND '.join(clauses)} ORDER BY created_at DESC",
        params,
    ).fetchall()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "Request ID",
            "Student Name",
            "Student ID",
            "Hostel Block",
            "Room",
            "Category",
            "Clothes Count",
            "Verified Count",
            "Batch ID",
            "Current Stage",
            "Collection Date",
            "Preferred Slot",
            "Estimated Turnaround",
            "Delayed",
            "Pickup Code",
            "Created At",
        ]
    )
    for r in rows:
        writer.writerow(
            [
                r["id"],
                r["student_name"],
                r["student_id"],
                r["hostel_block"],
                r["room_number"],
                r["laundry_category"],
                r["clothes_count"],
                r["verified_count"] if r["verified_count"] is not None else "",
                r["batch_id"] or "Unassigned",
                r["current_stage"],
                r["collection_date"],
                r["preferred_slot"],
                r["estimated_turnaround"],
                "Yes" if r["is_delayed"] else "No",
                r["pickup_code"],
                r["created_at"],
            ]
        )
    return output.getvalue()
