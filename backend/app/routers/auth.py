"""Authentication, registration, profile, and demo-account endpoints."""

from fastapi import APIRouter, Depends, Header, HTTPException, status

from app.database import db_session
from app.models.schemas import (
    AuthResponse,
    LoginPayload,
    PasswordChangePayload,
    ProfileUpdatePayload,
    RegisterPayload,
    UserPublic,
)
from app.services.auth_service import (
    build_user_public,
    compute_initials,
    create_session,
    get_current_user,
    hash_password,
    utc_now_iso,
    verify_password,
)
from app.services.workflow_service import create_notification, next_prefixed_id

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.get("/demo-accounts")
def list_demo_accounts():
    """Return clearly labeled demonstration credentials for academic evaluation."""
    return {
        "academic_notice": (
            "Simulated academic prototype credentials for LPU INT evaluation. "
            "Do not use for production deployments."
        ),
        "accounts": [
            {
                "role": "student",
                "label": "Student · Aarav Sharma (BH-2)",
                "email": "aarav.student@lpu.demo",
                "password_hint": "Student@123",
                "registration_no": "12214501",
            },
            {
                "role": "student",
                "label": "Student · Priya Nair (GH-1)",
                "email": "priya.student@lpu.demo",
                "password_hint": "Student@123",
                "registration_no": "12218924",
            },
            {
                "role": "staff",
                "label": "Laundry Staff · Rajesh Kumar",
                "email": "rajesh.staff@lpu.demo",
                "password_hint": "Staff@123",
                "employee_code": "EMP-LX-101",
            },
            {
                "role": "admin",
                "label": "Hostel Warden / Admin · Dr. V. Singh",
                "email": "admin@lpu.demo",
                "password_hint": "Admin@123",
                "employee_code": "ADM-LX-001",
            },
        ],
    }


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginPayload):
    with db_session() as conn:
        user_row = conn.execute(
            "SELECT * FROM users WHERE LOWER(email) = LOWER(?)",
            (payload.email.strip(),),
        ).fetchone()
        if not user_row or not verify_password(payload.password, user_row["password_hash"]):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )
        if not user_row["is_active"]:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This user account is currently deactivated.",
            )
        token = create_session(conn, user_row["id"])
        user = build_user_public(conn, user_row)
    return AuthResponse(token=token, user=UserPublic(**user))


@router.post("/register", response_model=AuthResponse, status_code=201)
def register(payload: RegisterPayload):
    with db_session() as conn:
        existing = conn.execute(
            "SELECT id FROM users WHERE LOWER(email) = LOWER(?)",
            (payload.email.strip(),),
        ).fetchone()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )

        prefix = (
            "USR-STU-"
            if payload.role == "student"
            else ("USR-STF-" if payload.role == "staff" else "USR-ADM-")
        )
        user_id = next_prefixed_id(conn, "users", prefix, pad=3)
        now = utc_now_iso()
        initials = compute_initials(payload.name)

        conn.execute(
            """
            INSERT INTO users (
                id, name, email, password_hash, role, phone, avatar_initials,
                is_demo, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
            """,
            (
                user_id,
                payload.name.strip(),
                payload.email.strip().lower(),
                hash_password(payload.password),
                payload.role,
                payload.phone.strip(),
                initials,
                now,
            ),
        )

        if payload.role == "student":
            reg_no = payload.registration_no.strip() or f"122{user_id.split('-')[-1]}99"
            stu_id = next_prefixed_id(conn, "students", "STU-", pad=3)
            conn.execute(
                """
                INSERT INTO students (id, user_id, registration_no, hostel_block, room_number, preferred_slot)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    stu_id,
                    user_id,
                    reg_no,
                    payload.hostel_block.strip() or "BH-1",
                    payload.room_number.strip() or "A-101",
                    payload.preferred_slot.strip() or "08:00 AM - 10:00 AM",
                ),
            )
        else:
            stf_id = next_prefixed_id(conn, "staff", "STF-", pad=3)
            emp_code = f"{'ADM' if payload.role == 'admin' else 'EMP'}-LX-{stf_id.split('-')[-1]}"
            conn.execute(
                """
                INSERT INTO staff (id, user_id, employee_code, assigned_zone, shift, designation, is_on_duty)
                VALUES (?, ?, ?, ?, ?, ?, 1)
                """,
                (
                    stf_id,
                    user_id,
                    emp_code,
                    payload.hostel_block or "All Campus Blocks",
                    "Morning (07:00 - 15:00)",
                    "Hostel Administrator" if payload.role == "admin" else "Laundry Staff Operator",
                ),
            )

        create_notification(
            conn,
            title="Welcome to LAUNDRYX",
            message="Your account is active. You can now schedule collections and track garments transparently.",
            category="system",
            user_id=user_id,
        )

        token = create_session(conn, user_id)
        user_row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        user = build_user_public(conn, user_row)
    return AuthResponse(token=token, user=UserPublic(**user))


@router.post("/logout")
def logout(
    authorization: str | None = Header(default=None),
    current_user: dict = Depends(get_current_user),
):
    if authorization and authorization.startswith("Bearer "):
        token = authorization.removeprefix("Bearer ").strip()
        with db_session() as conn:
            conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
    return {"message": "Signed out cleanly.", "user_id": current_user["id"]}


@router.get("/me", response_model=UserPublic)
def me(current_user: dict = Depends(get_current_user)):
    return UserPublic(**current_user)


@router.put("/profile", response_model=UserPublic)
def update_profile(
    payload: ProfileUpdatePayload,
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        user_row = conn.execute(
            "SELECT * FROM users WHERE id = ?", (current_user["id"],)
        ).fetchone()
        if not user_row:
            raise HTTPException(status_code=404, detail="User not found")

        new_name = payload.name.strip() if payload.name else user_row["name"]
        new_phone = payload.phone.strip() if payload.phone is not None else user_row["phone"]
        new_theme = payload.theme_preference or user_row["theme_preference"]
        n_email = int(payload.notify_email) if payload.notify_email is not None else user_row["notify_email"]
        n_stage = int(payload.notify_stage) if payload.notify_stage is not None else user_row["notify_stage"]
        n_pickup = int(payload.notify_pickup) if payload.notify_pickup is not None else user_row["notify_pickup"]
        n_dispute = int(payload.notify_dispute) if payload.notify_dispute is not None else user_row["notify_dispute"]

        conn.execute(
            """
            UPDATE users
            SET name = ?, phone = ?, avatar_initials = ?, theme_preference = ?,
                notify_email = ?, notify_stage = ?, notify_pickup = ?, notify_dispute = ?
            WHERE id = ?
            """,
            (
                new_name,
                new_phone,
                compute_initials(new_name),
                new_theme,
                n_email,
                n_stage,
                n_pickup,
                n_dispute,
                current_user["id"],
            ),
        )

        if current_user["role"] == "student":
            conn.execute(
                """
                UPDATE students
                SET hostel_block = COALESCE(?, hostel_block),
                    room_number = COALESCE(?, room_number),
                    preferred_slot = COALESCE(?, preferred_slot)
                WHERE user_id = ?
                """,
                (
                    payload.hostel_block,
                    payload.room_number,
                    payload.preferred_slot,
                    current_user["id"],
                ),
            )

        updated = conn.execute(
            "SELECT * FROM users WHERE id = ?", (current_user["id"],)
        ).fetchone()
        return UserPublic(**build_user_public(conn, updated))


@router.put("/password")
def change_password(
    payload: PasswordChangePayload,
    current_user: dict = Depends(get_current_user),
):
    with db_session() as conn:
        user_row = conn.execute(
            "SELECT * FROM users WHERE id = ?", (current_user["id"],)
        ).fetchone()
        if not verify_password(payload.current_password, user_row["password_hash"]):
            raise HTTPException(status_code=400, detail="Current password is incorrect.")
        conn.execute(
            "UPDATE users SET password_hash = ? WHERE id = ?",
            (hash_password(payload.new_password), current_user["id"]),
        )
    return {"message": "Password updated successfully."}
