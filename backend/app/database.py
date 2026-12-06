"""SQLite database initialization and connection management for LAUNDRYX."""

from contextlib import contextmanager
import sqlite3
from typing import Iterator

from app.config import get_settings

LAUNDRY_STAGES = [
    "Request Submitted",
    "Clothes Collected",
    "Tagging and Verification",
    "Washing",
    "Drying",
    "Quality Inspection",
    "Ready for Pickup",
    "Successfully Collected",
]

COMPLAINT_CATEGORIES = [
    "Missing clothes",
    "Damaged clothes",
    "Wrong clothes returned",
    "Delayed delivery",
    "Incorrect quantity",
    "Other issues",
]

COMPLAINT_STATUSES = [
    "Open",
    "Under Investigation",
    "Action Taken",
    "Resolved",
    "Closed",
]


def get_connection(db_path: str | None = None) -> sqlite3.Connection:
    """Create a configured SQLite connection with row factory and foreign keys."""
    target = db_path or str(get_settings().db_path)
    conn = sqlite3.connect(target, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA journal_mode = WAL;")
    return conn


@contextmanager
def db_session(db_path: str | None = None) -> Iterator[sqlite3.Connection]:
    """Context manager handling automatic commit, rollback, and close."""
    conn = get_connection(db_path)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('student', 'staff', 'admin')),
    phone TEXT DEFAULT '',
    avatar_initials TEXT NOT NULL,
    theme_preference TEXT NOT NULL DEFAULT 'dark',
    notify_email INTEGER NOT NULL DEFAULT 1,
    notify_stage INTEGER NOT NULL DEFAULT 1,
    notify_pickup INTEGER NOT NULL DEFAULT 1,
    notify_dispute INTEGER NOT NULL DEFAULT 1,
    is_active INTEGER NOT NULL DEFAULT 1,
    is_demo INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS students (
    id TEXT PRIMARY KEY,
    user_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    registration_no TEXT UNIQUE NOT NULL,
    hostel_block TEXT NOT NULL,
    room_number TEXT NOT NULL,
    preferred_slot TEXT DEFAULT '08:00 AM - 10:00 AM',
    laundry_plan TEXT NOT NULL DEFAULT 'Standard Hostel Plan'
);

CREATE TABLE IF NOT EXISTS staff (
    id TEXT PRIMARY KEY,
    user_id TEXT UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    employee_code TEXT UNIQUE NOT NULL,
    assigned_zone TEXT NOT NULL,
    shift TEXT NOT NULL,
    designation TEXT NOT NULL,
    is_on_duty INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS schedule_slots (
    id TEXT PRIMARY KEY,
    day_of_week TEXT NOT NULL,
    day_index INTEGER NOT NULL,
    slot_label TEXT NOT NULL,
    hostel_block TEXT NOT NULL,
    max_capacity INTEGER NOT NULL DEFAULT 12,
    booked_count INTEGER NOT NULL DEFAULT 0,
    estimated_turnaround_hours INTEGER NOT NULL DEFAULT 24,
    is_peak INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'Available'
);

CREATE TABLE IF NOT EXISTS laundry_batches (
    id TEXT PRIMARY KEY,
    batch_name TEXT NOT NULL,
    hostel_block TEXT NOT NULL,
    machine_no TEXT NOT NULL,
    assigned_staff_id TEXT REFERENCES staff(id) ON DELETE SET NULL,
    stage TEXT NOT NULL DEFAULT 'Clothes Collected',
    capacity_limit INTEGER NOT NULL DEFAULT 80,
    total_requests INTEGER NOT NULL DEFAULT 0,
    total_clothes INTEGER NOT NULL DEFAULT 0,
    is_delayed INTEGER NOT NULL DEFAULT 0,
    delay_reason TEXT DEFAULT '',
    estimated_completion TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS laundry_requests (
    id TEXT PRIMARY KEY,
    student_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    student_name TEXT NOT NULL,
    student_id TEXT NOT NULL,
    hostel_block TEXT NOT NULL,
    room_number TEXT NOT NULL,
    contact_number TEXT NOT NULL,
    laundry_category TEXT NOT NULL,
    clothes_count INTEGER NOT NULL,
    verified_count INTEGER,
    special_instructions TEXT DEFAULT '',
    collection_date TEXT NOT NULL,
    preferred_slot TEXT NOT NULL,
    slot_id TEXT REFERENCES schedule_slots(id) ON DELETE SET NULL,
    batch_id TEXT REFERENCES laundry_batches(id) ON DELETE SET NULL,
    current_stage TEXT NOT NULL DEFAULT 'Request Submitted',
    estimated_turnaround TEXT NOT NULL,
    is_delayed INTEGER NOT NULL DEFAULT 0,
    delay_reason TEXT DEFAULT '',
    has_missing_items INTEGER NOT NULL DEFAULT 0,
    has_damaged_items INTEGER NOT NULL DEFAULT 0,
    pickup_code TEXT NOT NULL,
    qr_token TEXT NOT NULL,
    is_demo INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS laundry_items (
    id TEXT PRIMARY KEY,
    request_id TEXT NOT NULL REFERENCES laundry_requests(id) ON DELETE CASCADE,
    student_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    student_name TEXT NOT NULL,
    batch_id TEXT REFERENCES laundry_batches(id) ON DELETE SET NULL,
    item_name TEXT NOT NULL,
    clothing_category TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    verified_quantity INTEGER NOT NULL DEFAULT 0,
    verification_status TEXT NOT NULL DEFAULT 'Pending',
    tag_code TEXT NOT NULL,
    condition_notes TEXT DEFAULT '',
    item_history TEXT NOT NULL DEFAULT '[]',
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS status_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id TEXT NOT NULL REFERENCES laundry_requests(id) ON DELETE CASCADE,
    stage TEXT NOT NULL,
    note TEXT DEFAULT '',
    updated_by TEXT NOT NULL,
    updated_by_role TEXT NOT NULL,
    is_delayed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS complaints (
    id TEXT PRIMARY KEY,
    request_id TEXT NOT NULL REFERENCES laundry_requests(id) ON DELETE CASCADE,
    student_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    student_name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    affected_item_count INTEGER NOT NULL DEFAULT 1,
    evidence_image_url TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Open',
    assigned_staff_id TEXT DEFAULT '',
    investigation_notes TEXT DEFAULT '',
    resolution_details TEXT DEFAULT '',
    dispute_history TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    resolved_at TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS pickup_records (
    id TEXT PRIMARY KEY,
    request_id TEXT UNIQUE NOT NULL REFERENCES laundry_requests(id) ON DELETE CASCADE,
    student_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    student_name TEXT NOT NULL,
    hostel_block TEXT NOT NULL,
    room_number TEXT NOT NULL,
    pickup_code TEXT NOT NULL,
    pickup_schedule TEXT NOT NULL,
    student_confirmed INTEGER NOT NULL DEFAULT 0,
    staff_verified INTEGER NOT NULL DEFAULT 0,
    verified_by TEXT DEFAULT '',
    handover_notes TEXT DEFAULT '',
    collected_at TEXT DEFAULT '',
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    target_role TEXT DEFAULT '',
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    category TEXT NOT NULL,
    related_id TEXT DEFAULT '',
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_requests_student ON laundry_requests(student_user_id);
CREATE INDEX IF NOT EXISTS idx_requests_stage ON laundry_requests(current_stage);
CREATE INDEX IF NOT EXISTS idx_requests_batch ON laundry_requests(batch_id);
CREATE INDEX IF NOT EXISTS idx_items_request ON laundry_items(request_id);
CREATE INDEX IF NOT EXISTS idx_complaints_request ON complaints(request_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
"""


def init_db(db_path: str | None = None) -> None:
    """Create all tables and indices if they do not exist."""
    with db_session(db_path) as conn:
        conn.executescript(SCHEMA_SQL)
