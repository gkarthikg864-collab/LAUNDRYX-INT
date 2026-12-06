"""Authentication, session management, and role authorization helpers.

Academic prototype notice: uses salted PBKDF2-HMAC-SHA256 hashing and SQLite-backed
bearer session tokens suitable for demonstration and evaluation.
"""

from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import secrets
import sqlite3
from typing import Callable

from fastapi import Depends, HTTPException, Header, status

from app.config import get_settings
from app.database import db_session


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def hash_password(password: str, salt: str | None = None) -> str:
    salt_val = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt_val.encode("utf-8"), 100_000
    ).hex()
    return f"{salt_val}${digest}"


def verify_password(password: str, stored_hash: str) -> bool:
    if "$" not in stored_hash:
        return False
    salt_val, expected_digest = stored_hash.split("$", 1)
    actual_digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt_val.encode("utf-8"), 100_000
    ).hex()
    return hmac.compare_digest(actual_digest, expected_digest)


def compute_initials(name: str) -> str:
    parts = [p for p in name.strip().split() if p]
    if not parts:
        return "LX"
    if len(parts) == 1:
        return parts[0][:2].upper()
    return (parts[0][0] + parts[-1][0]).upper()


def create_session(conn: sqlite3.Connection, user_id: str) -> str:
    token = f"lx_{secrets.token_urlsafe(32)}"
    now = datetime.now(timezone.utc)
    ttl = get_settings().session_ttl_hours
    expires = now + timedelta(hours=ttl)
    conn.execute(
        "INSERT INTO sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
        (
            token,
            user_id,
            now.strftime("%Y-%m-%dT%H:%M:%SZ"),
            expires.strftime("%Y-%m-%dT%H:%M:%SZ"),
        ),
    )
    return token


def build_user_public(conn: sqlite3.Connection, user_row: sqlite3.Row) -> dict:
    user = dict(user_row)
    user.pop("password_hash", None)
    user["notify_email"] = bool(user["notify_email"])
    user["notify_stage"] = bool(user["notify_stage"])
    user["notify_pickup"] = bool(user["notify_pickup"])
    user["notify_dispute"] = bool(user["notify_dispute"])
    user["is_active"] = bool(user["is_active"])
    user["is_demo"] = bool(user["is_demo"])

    if user["role"] == "student":
        stu = conn.execute(
            "SELECT * FROM students WHERE user_id = ?", (user["id"],)
        ).fetchone()
        if stu:
            user["registration_no"] = stu["registration_no"]
            user["hostel_block"] = stu["hostel_block"]
            user["room_number"] = stu["room_number"]
            user["preferred_slot"] = stu["preferred_slot"]
            user["laundry_plan"] = stu["laundry_plan"]
    else:
        stf = conn.execute(
            "SELECT * FROM staff WHERE user_id = ?", (user["id"],)
        ).fetchone()
        if stf:
            user["employee_code"] = stf["employee_code"]
            user["assigned_zone"] = stf["assigned_zone"]
            user["shift"] = stf["shift"]
            user["designation"] = stf["designation"]
            user["is_on_duty"] = bool(stf["is_on_duty"])
    return user


def get_current_user(authorization: str | None = Header(default=None)) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Provide a valid Bearer token.",
        )
    token = authorization.removeprefix("Bearer ").strip()
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Empty authentication token.",
        )
    with db_session() as conn:
        sess = conn.execute(
            "SELECT * FROM sessions WHERE token = ?", (token,)
        ).fetchone()
        if not sess:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Session expired or invalid. Please sign in again.",
            )
        expires_dt = datetime.strptime(sess["expires_at"], "%Y-%m-%dT%H:%M:%SZ").replace(
            tzinfo=timezone.utc
        )
        if expires_dt < datetime.now(timezone.utc):
            conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Session expired. Please sign in again.",
            )
        user_row = conn.execute(
            "SELECT * FROM users WHERE id = ?", (sess["user_id"],)
        ).fetchone()
        if not user_row or not user_row["is_active"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is deactivated or missing.",
            )
        return build_user_public(conn, user_row)


def require_roles(*allowed_roles: str) -> Callable:
    def dependency(current_user: dict = Depends(get_current_user)) -> dict:
        if current_user["role"] not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{current_user['role']}' is not authorized for this action.",
            )
        return current_user

    return dependency
