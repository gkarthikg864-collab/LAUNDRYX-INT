"""Idempotent academic demonstration seed data for LAUNDRYX."""

from datetime import datetime, timedelta, timezone
import json
import sqlite3

from app.database import LAUNDRY_STAGES
from app.services.auth_service import hash_password
from app.services.workflow_service import recompute_batch_totals, recompute_slot_bookings


def _ts(days_offset: int = 0, hours_offset: int = 0) -> str:
    base = datetime.now(timezone.utc) + timedelta(days=days_offset, hours=hours_offset)
    return base.strftime("%Y-%m-%dT%H:%M:%SZ")


def _date(days_offset: int = 0) -> str:
    base = datetime.now(timezone.utc) + timedelta(days=days_offset)
    return base.strftime("%Y-%m-%d")


def seed_database(conn: sqlite3.Connection, force_reset: bool = False) -> None:
    if force_reset:
        for table in (
            "sessions",
            "notifications",
            "pickup_records",
            "complaints",
            "status_history",
            "laundry_items",
            "laundry_requests",
            "laundry_batches",
            "schedule_slots",
            "staff",
            "students",
            "users",
        ):
            conn.execute(f"DELETE FROM {table}")

    existing_users = conn.execute("SELECT COUNT(*) AS cnt FROM users").fetchone()["cnt"]
    if existing_users > 0:
        return

    # 1. Users (clearly identified academic demo accounts)
    demo_users = [
        (
            "USR-STU-001",
            "Aarav Sharma (Demo Student)",
            "aarav.student@lpu.demo",
            hash_password("Student@123"),
            "student",
            "+91 98765 11001",
            "AS",
            _ts(-18),
        ),
        (
            "USR-STU-002",
            "Priya Nair (Demo Student)",
            "priya.student@lpu.demo",
            hash_password("Student@123"),
            "student",
            "+91 98765 11002",
            "PN",
            _ts(-15),
        ),
        (
            "USR-STU-003",
            "Rohan Verma (Demo Student)",
            "rohan.student@lpu.demo",
            hash_password("Student@123"),
            "student",
            "+91 98765 11003",
            "RV",
            _ts(-12),
        ),
        (
            "USR-STF-001",
            "Rajesh Kumar (Demo Staff)",
            "rajesh.staff@lpu.demo",
            hash_password("Staff@123"),
            "staff",
            "+91 98765 22001",
            "RK",
            _ts(-25),
        ),
        (
            "USR-STF-002",
            "Meena Kumari (Demo Staff)",
            "meena.staff@lpu.demo",
            hash_password("Staff@123"),
            "staff",
            "+91 98765 22002",
            "MK",
            _ts(-25),
        ),
        (
            "USR-ADM-001",
            "Dr. Vikramaditya Singh (Warden / Admin)",
            "admin@lpu.demo",
            hash_password("Admin@123"),
            "admin",
            "+91 98765 33001",
            "VS",
            _ts(-30),
        ),
    ]
    conn.executemany(
        """
        INSERT INTO users (id, name, email, password_hash, role, phone, avatar_initials, is_demo, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
        """,
        demo_users,
    )

    conn.executemany(
        """
        INSERT INTO students (id, user_id, registration_no, hostel_block, room_number, preferred_slot, laundry_plan)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        [
            ("STU-001", "USR-STU-001", "12214501", "BH-2", "B-408", "08:00 AM - 10:00 AM", "LPU Semester Unlimited Wash"),
            ("STU-002", "USR-STU-002", "12218924", "GH-1", "A-214", "10:00 AM - 12:00 PM", "LPU Semester Standard Plan"),
            ("STU-003", "USR-STU-003", "12216310", "BH-1", "C-112", "04:00 PM - 06:00 PM", "LPU Semester Unlimited Wash"),
        ],
    )

    conn.executemany(
        """
        INSERT INTO staff (id, user_id, employee_code, assigned_zone, shift, designation, is_on_duty)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        [
            ("STF-001", "USR-STF-001", "EMP-LX-101", "BH-1 & BH-2 Laundry Wing", "Morning (07:00 - 15:00)", "Senior Wash & Batch Operator", 1),
            ("STF-002", "USR-STF-002", "EMP-LX-102", "GH-1 & GH-2 Laundry Wing", "Afternoon (13:00 - 21:00)", "Tagging & Quality Inspection Lead", 1),
            ("STF-003", "USR-ADM-001", "ADM-LX-001", "All Campus Hostels", "Oversight (09:00 - 18:00)", "Hostel Warden & System Administrator", 1),
        ],
    )

    # 2. Weekly Schedule Slots
    slots = [
        ("SLOT-MON-AM", "Monday", 0, "08:00 AM - 10:00 AM", "BH-1 / BH-2", 10, 24, 0, "Available"),
        ("SLOT-MON-PM", "Monday", 0, "04:00 PM - 06:00 PM", "GH-1 / GH-2", 10, 24, 0, "Available"),
        ("SLOT-TUE-AM", "Tuesday", 1, "08:00 AM - 10:00 AM", "BH-1 / BH-2", 10, 24, 0, "Available"),
        ("SLOT-TUE-PM", "Tuesday", 1, "04:00 PM - 06:00 PM", "All Blocks", 12, 24, 0, "Available"),
        ("SLOT-WED-AM", "Wednesday", 2, "10:00 AM - 12:00 PM", "BH-2 / BH-3", 10, 24, 0, "Available"),
        ("SLOT-THU-AM", "Thursday", 3, "08:00 AM - 10:00 AM", "GH-1 / BH-1", 10, 24, 0, "Available"),
        ("SLOT-FRI-PM", "Friday", 4, "04:00 PM - 06:00 PM", "All Blocks", 10, 30, 1, "Available"),
        ("SLOT-SAT-AM", "Saturday", 5, "08:00 AM - 10:00 AM", "All Blocks", 4, 36, 1, "Full"),
        ("SLOT-SAT-PM", "Saturday", 5, "02:00 PM - 04:00 PM", "All Blocks", 8, 36, 1, "Available"),
        ("SLOT-SUN-AM", "Sunday", 6, "09:00 AM - 11:00 AM", "All Blocks", 6, 36, 1, "Filling Fast"),
        ("SLOT-SUN-PM", "Sunday", 6, "04:00 PM - 06:00 PM", "All Blocks", 8, 30, 1, "Available"),
    ]
    conn.executemany(
        """
        INSERT INTO schedule_slots (
            id, day_of_week, day_index, slot_label, hostel_block,
            max_capacity, booked_count, estimated_turnaround_hours, is_peak, status
        ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)
        """,
        slots,
    )

    # 3. Laundry Batches
    batches = [
        ("BCH-2026-041", "BH-2 Morning Regular Batch", "BH-2", "WM-01", "STF-001", "Washing", 80, 0, "", _ts(0, 6), _ts(-1), _ts(0, -1)),
        ("BCH-2026-042", "BH-1 / BH-2 Folded Ready Batch", "BH-2", "WM-02", "STF-001", "Ready for Pickup", 80, 0, "", _ts(0, -1), _ts(-2), _ts(0, -2)),
        ("BCH-2026-043", "Weekend Heavy Bedding Batch", "GH-1", "WM-04", "STF-002", "Quality Inspection", 70, 1, "High weekend load & dryer calibration", _ts(0, 8), _ts(-2), _ts(0, -1)),
        ("BCH-2026-044", "Whites & Lab Coats Express", "BH-1", "WM-03", "STF-002", "Drying", 60, 0, "", _ts(0, 3), _ts(-1), _ts(0, -1)),
    ]
    conn.executemany(
        """
        INSERT INTO laundry_batches (
            id, batch_name, hostel_block, machine_no, assigned_staff_id, stage,
            capacity_limit, total_requests, total_clothes, is_delayed, delay_reason,
            estimated_completion, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?, ?)
        """,
        batches,
    )

    # 4. Laundry Requests covering all 8 stages
    requests_seed = [
        ("LX-2026-1001", "USR-STU-001", "Aarav Sharma (Demo Student)", "12214501", "BH-2", "B-408", "+91 98765 11001", "Regular Wash & Fold", 12, 12, "Separate dark jeans from white tee", _date(0), "08:00 AM - 10:00 AM", "SLOT-SAT-AM", "BCH-2026-041", "Washing", "24 hrs", 0, "", 0, 0, "LX-4821", "QR-LX-2026-1001", _ts(-1, -4), _ts(0, -1)),
        ("LX-2026-1002", "USR-STU-001", "Aarav Sharma (Demo Student)", "12214501", "BH-2", "B-408", "+91 98765 11001", "Whites & Uniforms", 8, 8, "Light starch on lab coat", _date(-2), "08:00 AM - 10:00 AM", "SLOT-MON-AM", "BCH-2026-042", "Ready for Pickup", "24 hrs", 0, "", 0, 0, "LX-7392", "QR-LX-2026-1002", _ts(-2, -2), _ts(0, -2)),
        ("LX-2026-1003", "USR-STU-002", "Priya Nair (Demo Student)", "12218924", "GH-1", "A-214", "+91 98765 11002", "Heavy Bedding & Towels", 6, 6, "Gentle spin on quilt cover", _date(-1), "04:00 PM - 06:00 PM", "SLOT-SAT-AM", "BCH-2026-043", "Quality Inspection", "36 hrs (Peak)", 1, "Weekend peak queue + dryer inspection", 1, 0, "LX-5190", "QR-LX-2026-1003", _ts(-2, -5), _ts(0, -1)),
        ("LX-2026-1004", "USR-STU-003", "Rohan Verma (Demo Student)", "12216310", "BH-1", "C-112", "+91 98765 11003", "Delicate / Express", 7, 7, "Cold wash only", _date(0), "04:00 PM - 06:00 PM", "SLOT-SUN-AM", "BCH-2026-044", "Drying", "18 hrs", 0, "", 0, 0, "LX-6604", "QR-LX-2026-1004", _ts(-1, 2), _ts(0, -1)),
        ("LX-2026-1005", "USR-STU-001", "Aarav Sharma (Demo Student)", "12214501", "BH-2", "B-408", "+91 98765 11001", "Regular Wash & Fold", 10, 10, "Standard fold", _date(0), "08:00 AM - 10:00 AM", "SLOT-SAT-AM", None, "Request Submitted", "24 hrs", 0, "", 0, 0, "LX-8145", "QR-LX-2026-1005", _ts(0, -2), _ts(0, -2)),
        ("LX-2026-1006", "USR-STU-002", "Priya Nair (Demo Student)", "12218924", "GH-1", "A-214", "+91 98765 11002", "Regular Wash & Fold", 9, 9, "Hang dry kurti", _date(0), "10:00 AM - 12:00 PM", "SLOT-WED-AM", None, "Clothes Collected", "24 hrs", 0, "", 0, 0, "LX-9203", "QR-LX-2026-1006", _ts(0, -4), _ts(0, -3)),
        ("LX-2026-1007", "USR-STU-003", "Rohan Verma (Demo Student)", "12216310", "BH-1", "C-112", "+91 98765 11003", "Whites & Uniforms", 11, 11, "Extra rinse", _date(-1), "08:00 AM - 10:00 AM", "SLOT-SAT-AM", "BCH-2026-041", "Tagging and Verification", "24 hrs", 0, "", 0, 0, "LX-3087", "QR-LX-2026-1007", _ts(-1, -1), _ts(0, -2)),
        ("LX-2026-1008", "USR-STU-001", "Aarav Sharma (Demo Student)", "12214501", "BH-2", "B-408", "+91 98765 11001", "Regular Wash & Fold", 14, 14, "Normal cycle", _date(-5), "08:00 AM - 10:00 AM", "SLOT-MON-AM", "BCH-2026-042", "Successfully Collected", "24 hrs", 0, "", 0, 0, "LX-1120", "QR-LX-2026-1008", _ts(-5, -4), _ts(-4, -2)),
        ("LX-2026-1009", "USR-STU-002", "Priya Nair (Demo Student)", "12218924", "GH-1", "A-214", "+91 98765 11002", "Heavy Bedding & Towels", 5, 5, "Warm tumble dry", _date(-6), "04:00 PM - 06:00 PM", "SLOT-TUE-PM", "BCH-2026-043", "Successfully Collected", "24 hrs", 0, "", 0, 1, "LX-2254", "QR-LX-2026-1009", _ts(-6, -3), _ts(-5, -1)),
        ("LX-2026-1010", "USR-STU-003", "Rohan Verma (Demo Student)", "12216310", "BH-1", "C-112", "+91 98765 11003", "Regular Wash & Fold", 13, 13, "No fabric softener", _date(-4), "09:00 AM - 11:00 AM", "SLOT-SUN-AM", "BCH-2026-042", "Successfully Collected", "24 hrs", 0, "", 0, 0, "LX-5509", "QR-LX-2026-1010", _ts(-4, -5), _ts(-3, -4)),
    ]
    conn.executemany(
        """
        INSERT INTO laundry_requests (
            id, student_user_id, student_name, student_id, hostel_block, room_number,
            contact_number, laundry_category, clothes_count, verified_count,
            special_instructions, collection_date, preferred_slot, slot_id, batch_id,
            current_stage, estimated_turnaround, is_delayed, delay_reason,
            has_missing_items, has_damaged_items, pickup_code, qr_token,
            is_demo, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
        """,
        requests_seed,
    )

    # 5. Status History for each request up to its current stage
    for r in requests_seed:
        req_id, _, stu_name, _, _, _, _, _, _, _, _, _, _, _, _, stage, _, delayed, delay_reason, _, _, _, _, created_at, _ = r
        target_idx = LAUNDRY_STAGES.index(stage)
        for idx in range(target_idx + 1):
            st_name = LAUNDRY_STAGES[idx]
            actor = stu_name if idx == 0 else ("Rajesh Kumar (Demo Staff)" if idx < 7 else stu_name)
            actor_role = "student" if idx in (0, 7) else "staff"
            note = (
                "Student submitted digital request & generated garment tags"
                if idx == 0
                else (delay_reason if (idx == target_idx and delayed) else f"Verified transition to {st_name}")
            )
            conn.execute(
                """
                INSERT INTO status_history (request_id, stage, note, updated_by, updated_by_role, is_delayed, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (req_id, st_name, note, actor, actor_role, 1 if (idx == target_idx and delayed) else 0, _ts(-2, idx * 2)),
            )

    # 6. Laundry Items with unique IDs & QR tag codes
    items_seed = [
        ("ITM-0001", "LX-2026-1001", "USR-STU-001", "Aarav Sharma (Demo Student)", "BCH-2026-041", "Navy & Black Polo T-Shirts", "Tops & Shirts", 6, 6, "Verified", "TAG-1001-01", "Color fastness checked", _ts(-1)),
        ("ITM-0002", "LX-2026-1001", "USR-STU-001", "Aarav Sharma (Demo Student)", "BCH-2026-041", "Denim Jeans & Chinos", "Bottoms & Denim", 4, 4, "Verified", "TAG-1001-02", "Pockets emptied & tagged", _ts(-1)),
        ("ITM-0003", "LX-2026-1001", "USR-STU-001", "Aarav Sharma (Demo Student)", "BCH-2026-041", "Microfiber Gym Towels", "Towels", 2, 2, "Verified", "TAG-1001-03", "Paired successfully", _ts(-1)),
        ("ITM-0004", "LX-2026-1002", "USR-STU-001", "Aarav Sharma (Demo Student)", "BCH-2026-042", "LPU White Lab Coats", "Uniforms / Formals", 3, 3, "Verified", "TAG-1002-01", "Pressed & packed", _ts(0, -3)),
        ("ITM-0005", "LX-2026-1002", "USR-STU-001", "Aarav Sharma (Demo Student)", "BCH-2026-042", "Formal White Shirts", "Uniforms / Formals", 5, 5, "Verified", "TAG-1002-02", "No stains remaining", _ts(0, -3)),
        ("ITM-0006", "LX-2026-1003", "USR-STU-002", "Priya Nair (Demo Student)", "BCH-2026-043", "Single Hostel Bedsheets", "Bedding & Linen", 3, 2, "Missing", "TAG-1003-01", "1 floral bedsheet pending QC shelf check", _ts(0, -1)),
        ("ITM-0007", "LX-2026-1003", "USR-STU-002", "Priya Nair (Demo Student)", "BCH-2026-043", "Cotton Bath Towels", "Towels", 3, 3, "Verified", "TAG-1003-02", "Verified at dryer offload", _ts(0, -1)),
        ("ITM-0008", "LX-2026-1004", "USR-STU-003", "Rohan Verma (Demo Student)", "BCH-2026-044", "Woolen & Delicate Hoodies", "Delicates", 4, 4, "Verified", "TAG-1004-01", "Cold wash tag applied", _ts(0, -2)),
        ("ITM-0009", "LX-2026-1004", "USR-STU-003", "Rohan Verma (Demo Student)", "BCH-2026-044", "Casual Cotton Tees", "Tops & Shirts", 3, 3, "Verified", "TAG-1004-02", "Tagged at collection", _ts(0, -2)),
        ("ITM-0010", "LX-2026-1005", "USR-STU-001", "Aarav Sharma (Demo Student)", None, "Casual Shirts & Shorts", "Tops & Shirts", 10, 0, "Pending", "TAG-1005-01", "Awaiting hostel doorstep collection", _ts(0, -2)),
        ("ITM-0011", "LX-2026-1007", "USR-STU-003", "Rohan Verma (Demo Student)", "BCH-2026-041", "Formal Trousers & Shirts", "Uniforms / Formals", 11, 11, "Verified", "TAG-1007-01", "Scanned into batch BCH-2026-041", _ts(0, -2)),
        ("ITM-0012", "LX-2026-1009", "USR-STU-002", "Priya Nair (Demo Student)", "BCH-2026-043", "Quilt Cover & Pillowcases", "Bedding & Linen", 5, 4, "Damaged", "TAG-1009-01", "Minor zipper snag resolved via tailoring desk", _ts(-5, -1)),
    ]
    for it in items_seed:
        history = [
            {"timestamp": it[12], "event": f"Status: {it[9]} · {it[11]}", "actor": "Rajesh Kumar (Demo Staff)"}
        ]
        conn.execute(
            """
            INSERT INTO laundry_items (
                id, request_id, student_user_id, student_name, batch_id,
                item_name, clothing_category, quantity, verified_quantity,
                verification_status, tag_code, condition_notes, item_history, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (*it[:12], json.dumps(history), it[12]),
        )

    # 7. Pickup Records
    conn.executemany(
        """
        INSERT INTO pickup_records (
            id, request_id, student_user_id, student_name, hostel_block, room_number,
            pickup_code, pickup_schedule, student_confirmed, staff_verified,
            verified_by, handover_notes, collected_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        [
            ("PKP-0001", "LX-2026-1002", "USR-STU-001", "Aarav Sharma (Demo Student)", "BH-2", "B-408", "LX-7392", f"{_date(-2)} · 08:00 AM - 10:00 AM", 0, 0, "", "Ready at BH-2 Counter Rack B", "", _ts(0, -2)),
            ("PKP-0002", "LX-2026-1008", "USR-STU-001", "Aarav Sharma (Demo Student)", "BH-2", "B-408", "LX-1120", f"{_date(-5)} · 08:00 AM - 10:00 AM", 1, 1, "Rajesh Kumar (Demo Staff)", "Verified all 14 items", _ts(-4, -2), _ts(-4, -2)),
            ("PKP-0003", "LX-2026-1009", "USR-STU-002", "Priya Nair (Demo Student)", "GH-1", "A-214", "LX-2254", f"{_date(-6)} · 04:00 PM - 06:00 PM", 1, 1, "Meena Kumari (Demo Staff)", "Handed over after zipper repair", _ts(-5, -1), _ts(-5, -1)),
            ("PKP-0004", "LX-2026-1010", "USR-STU-003", "Rohan Verma (Demo Student)", "BH-1", "C-112", "LX-5509", f"{_date(-4)} · 09:00 AM - 11:00 AM", 1, 1, "Rajesh Kumar (Demo Staff)", "Zero discrepancy", _ts(-3, -4), _ts(-3, -4)),
        ],
    )

    # 8. Complaints & Dispute History
    complaints_seed = [
        (
            "CMP-2026-301",
            "LX-2026-1003",
            "USR-STU-002",
            "Priya Nair (Demo Student)",
            "Missing clothes",
            "Submitted 3 single bedsheets under TAG-1003-01, quality check shows only 2 bedsheets folded in batch BCH-2026-043.",
            1,
            "",
            "Under Investigation",
            "STF-002",
            "Cross-checking dryer drum #4 and GH-1 sorting rack for floral cotton bedsheet.",
            "",
            json.dumps([
                {"timestamp": _ts(-1, -4), "action": "Complaint Filed", "actor": "Priya Nair (Demo Student)", "note": "Reported 1 missing floral bedsheet."},
                {"timestamp": _ts(0, -3), "action": "Under Investigation", "actor": "Meena Kumari (Demo Staff)", "note": "Assigned to QC Lead; inspecting adjacent drying bin."},
            ]),
            _ts(-1, -4),
            _ts(0, -3),
            "",
        ),
        (
            "CMP-2026-302",
            "LX-2026-1001",
            "USR-STU-001",
            "Aarav Sharma (Demo Student)",
            "Delayed delivery",
            "Saturday morning slot processing is taking longer than the standard 24-hour expectation.",
            12,
            "",
            "Open",
            "STF-001",
            "",
            "",
            json.dumps([
                {"timestamp": _ts(0, -2), "action": "Complaint Filed", "actor": "Aarav Sharma (Demo Student)", "note": "Requested status priority check for Sunday placement test shirts."},
            ]),
            _ts(0, -2),
            _ts(0, -2),
            "",
        ),
        (
            "CMP-2026-303",
            "LX-2026-1009",
            "USR-STU-002",
            "Priya Nair (Demo Student)",
            "Damaged clothes",
            "Quilt cover zipper snagged slightly during high-speed spin.",
            1,
            "",
            "Resolved",
            "STF-002",
            "Inspected quilt cover at GH-1 QC counter; confirmed minor seam catch.",
            "Repaired zipper runner free of charge at campus tailoring desk and issued priority wash voucher.",
            json.dumps([
                {"timestamp": _ts(-5, -6), "action": "Complaint Filed", "actor": "Priya Nair (Demo Student)", "note": "Reported zipper snag on quilt cover."},
                {"timestamp": _ts(-5, -4), "action": "Action Taken", "actor": "Meena Kumari (Demo Staff)", "note": "Sent to hostel tailoring desk for complimentary repair."},
                {"timestamp": _ts(-5, -1), "action": "Resolved", "actor": "Dr. Vikramaditya Singh (Warden / Admin)", "note": "Student confirmed satisfactory repair and received handover."},
            ]),
            _ts(-5, -6),
            _ts(-5, -1),
            _ts(-5, -1),
        ),
        (
            "CMP-2026-304",
            "LX-2026-1010",
            "USR-STU-003",
            "Rohan Verma (Demo Student)",
            "Wrong clothes returned",
            "One navy hoodie belonged to room C-114 instead of C-112.",
            1,
            "",
            "Closed",
            "STF-001",
            "Scanned QR garment tag TAG-1010-03 and swapped mismatched hoodie with C-114.",
            "Matched via tag registry within 45 minutes and delivered correct hoodie to room C-112.",
            json.dumps([
                {"timestamp": _ts(-3, -6), "action": "Complaint Filed", "actor": "Rohan Verma (Demo Student)", "note": "Wrong hoodie size found in folded pack."},
                {"timestamp": _ts(-3, -5), "action": "Resolved", "actor": "Rajesh Kumar (Demo Staff)", "note": "Traced tag code and swapped item cleanly."},
                {"timestamp": _ts(-3, -4), "action": "Closed", "actor": "Rohan Verma (Demo Student)", "note": "Confirmed correct item received."},
            ]),
            _ts(-3, -6),
            _ts(-3, -4),
            _ts(-3, -4),
        ),
    ]
    conn.executemany(
        """
        INSERT INTO complaints (
            id, request_id, student_user_id, student_name, category, description,
            affected_item_count, evidence_image_url, status, assigned_staff_id,
            investigation_notes, resolution_details, dispute_history,
            created_at, updated_at, resolved_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        complaints_seed,
    )

    # 9. Notifications
    notifications_seed = [
        ("NTF-0001", "USR-STU-001", "", "Ready for Pickup · LX-2026-1002", "Your 8 Whites & Uniforms items are packed at BH-2 Counter. Pickup code: LX-7392.", "pickup", "LX-2026-1002", 0, _ts(0, -2)),
        ("NTF-0002", "USR-STU-001", "", "Washing Started · LX-2026-1001", "Batch BCH-2026-041 (12 items) is now washing in machine WM-01.", "stage", "LX-2026-1001", 0, _ts(0, -1)),
        ("NTF-0003", "USR-STU-002", "", "Complaint Updated · CMP-2026-301", "QC Lead Meena Kumari is inspecting dryer drum #4 for your missing bedsheet.", "complaint", "CMP-2026-301", 0, _ts(0, -3)),
        ("NTF-0004", "USR-STU-002", "", "Laundry Delayed · LX-2026-1003", "Weekend peak load caused an extra inspection cycle on batch BCH-2026-043.", "delay", "LX-2026-1003", 1, _ts(0, -1)),
        ("NTF-0005", None, "staff", "New Incoming Request · LX-2026-1005", "Aarav Sharma (BH-2, B-408) submitted 10 items for collection.", "request", "LX-2026-1005", 0, _ts(0, -2)),
        ("NTF-0006", None, "staff", "Open Complaint · CMP-2026-302", "Aarav Sharma flagged a delivery turnaround concern on LX-2026-1001.", "complaint", "CMP-2026-302", 0, _ts(0, -2)),
        ("NTF-0007", None, "admin", "Weekend Peak Capacity Alert", "Saturday morning slot (SLOT-SAT-AM) has reached 100% capacity.", "system", "SLOT-SAT-AM", 0, _ts(0, -1)),
    ]
    conn.executemany(
        """
        INSERT INTO notifications (id, user_id, target_role, title, message, category, related_id, is_read, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        notifications_seed,
    )

    # Recompute exact batch totals and slot bookings from live rows
    for slot in slots:
        recompute_slot_bookings(conn, slot[0])
    for batch in batches:
        recompute_batch_totals(conn, batch[0])
