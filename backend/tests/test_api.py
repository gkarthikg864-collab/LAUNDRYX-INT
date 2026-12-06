"""Comprehensive end-to-end integration tests for the LAUNDRYX FastAPI backend."""

import os
from pathlib import Path
import tempfile

import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def client(tmp_path: Path):
    db_file = tmp_path / "test_laundryx.db"
    upload_dir = tmp_path / "uploads"
    os.environ["LAUNDRYX_DB_PATH"] = str(db_file)
    os.environ["LAUNDRYX_UPLOAD_DIR"] = str(upload_dir)

    from app.config import get_settings

    get_settings.cache_clear()
    from app.main import create_app

    app = create_app()
    with TestClient(app) as tc:
        yield tc

    get_settings.cache_clear()


def _login(client: TestClient, email: str, password: str) -> dict:
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    return resp.json()


def test_health_and_demo_accounts(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["app"] == "LAUNDRYX"

    demo = client.get("/api/auth/demo-accounts")
    assert demo.status_code == 200
    assert len(demo.json()["accounts"]) >= 3


def test_register_login_and_profile_update(client: TestClient):
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Kabir Mehta",
            "email": "kabir.test@lpu.demo",
            "password": "Password@123",
            "role": "student",
            "phone": "+91 90000 12345",
            "registration_no": "12299999",
            "hostel_block": "BH-3",
            "room_number": "D-305",
        },
    )
    assert reg.status_code == 201, reg.text
    token = reg.json()["token"]
    headers = {"Authorization": f"Bearer {token}"}

    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["hostel_block"] == "BH-3"

    upd = client.put(
        "/api/auth/profile",
        headers=headers,
        json={"room_number": "D-309", "theme_preference": "light"},
    )
    assert upd.status_code == 200
    assert upd.json()["room_number"] == "D-309"
    assert upd.json()["theme_preference"] == "light"


def test_full_laundry_lifecycle_and_complaint_workflow(client: TestClient):
    stu_auth = _login(client, "aarav.student@lpu.demo", "Student@123")
    stf_auth = _login(client, "rajesh.staff@lpu.demo", "Staff@123")
    adm_auth = _login(client, "admin@lpu.demo", "Admin@123")

    stu_h = {"Authorization": f"Bearer {stu_auth['token']}"}
    stf_h = {"Authorization": f"Bearer {stf_auth['token']}"}
    adm_h = {"Authorization": f"Bearer {adm_auth['token']}"}

    # 1. Student creates laundry request
    created = client.post(
        "/api/requests",
        headers=stu_h,
        json={
            "student_name": "Aarav Sharma",
            "student_id": "12214501",
            "hostel_block": "BH-2",
            "room_number": "B-408",
            "contact_number": "+91 98765 11001",
            "laundry_category": "Regular Wash & Fold",
            "clothes_count": 9,
            "special_instructions": "Low spin cycle",
            "collection_date": "2026-12-08",
            "preferred_slot": "08:00 AM - 10:00 AM",
            "slot_id": "SLOT-TUE-AM",
            "items": [
                {"item_name": "T-Shirts", "clothing_category": "Tops & Shirts", "quantity": 5},
                {"item_name": "Jeans", "clothing_category": "Bottoms & Denim", "quantity": 4},
            ],
        },
    )
    assert created.status_code == 201, created.text
    req_data = created.json()
    req_id = req_data["id"]
    pickup_code = req_data["pickup_code"]
    assert req_data["current_stage"] == "Request Submitted"
    assert len(req_data["items"]) == 2

    # 2. Staff creates batch and assigns request
    batch_res = client.post(
        "/api/batches",
        headers=stf_h,
        json={
            "batch_name": "BH-2 Afternoon Test Batch",
            "hostel_block": "BH-2",
            "machine_no": "WM-05",
            "assigned_staff_id": "STF-001",
            "capacity_limit": 80,
            "estimated_completion": "2026-12-09 10:00 AM",
            "request_ids": [req_id],
        },
    )
    assert batch_res.status_code == 201, batch_res.text
    batch_id = batch_res.json()["id"]

    assign_res = client.post(
        f"/api/batches/{batch_id}/assign",
        headers=stf_h,
        json={"request_ids": [req_id]},
    )
    assert assign_res.status_code == 200
    assert assign_res.json()["total_clothes"] == 9

    # 3. Verify garment tag item
    first_item_id = req_data["items"][0]["id"]
    ver_res = client.put(
        f"/api/items/{first_item_id}/verify",
        headers=stf_h,
        json={
            "verified_quantity": 4,
            "verification_status": "Missing",
            "condition_notes": "1 shirt missing during intake sort",
        },
    )
    assert ver_res.status_code == 200
    assert ver_res.json()["verification_status"] == "Missing"

    # 4. Progress batch through Washing -> Ready for Pickup
    stage_res = client.post(
        f"/api/batches/{batch_id}/stage",
        headers=stf_h,
        json={"stage": "Washing", "note": "Detergent cycle started"},
    )
    assert stage_res.status_code == 200

    # 5. Student submits complaint with PNG image evidence
    fake_png = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4"
    cmp_res = client.post(
        "/api/complaints",
        headers=stu_h,
        data={
            "request_id": req_id,
            "category": "Missing clothes",
            "description": "Missing 1 blue t-shirt from verified intake.",
            "affected_item_count": "1",
        },
        files={"evidence_image": ("shirt.png", fake_png, "image/png")},
    )
    assert cmp_res.status_code == 201, cmp_res.text
    cmp_id = cmp_res.json()["id"]
    assert cmp_res.json()["evidence_image_url"].startswith("/uploads/")

    # 6. Staff resolves complaint
    resolve_res = client.put(
        f"/api/complaints/{cmp_id}",
        headers=stf_h,
        json={
            "status": "Resolved",
            "investigation_notes": "Located in adjacent folding bin.",
            "resolution_details": "Returned to student packet.",
            "note": "Matched via QR tag",
        },
    )
    assert resolve_res.status_code == 200
    assert resolve_res.json()["status"] == "Resolved"

    # 7. Mark request Ready for Pickup and verify handover code
    ready_res = client.post(
        f"/api/requests/{req_id}/stage",
        headers=stf_h,
        json={"stage": "Ready for Pickup", "note": "Folded & ready at desk"},
    )
    assert ready_res.status_code == 200
    assert ready_res.json()["pickup_record"] is not None

    verify_pickup = client.post(
        f"/api/pickups/{req_id}/staff-verify",
        headers=stf_h,
        json={"pickup_code": pickup_code, "handover_notes": "Handed over cleanly"},
    )
    assert verify_pickup.status_code == 200
    assert verify_pickup.json()["staff_verified"] is True

    # 8. Analytics & CSV export reflect updated live counts
    analytics = client.get("/api/analytics", headers=adm_h)
    assert analytics.status_code == 200
    summary = analytics.json()["summary"]
    assert summary["total_requests"] >= 11
    assert summary["resolved_complaints"] >= 3

    csv_res = client.get("/api/analytics/export", headers=adm_h)
    assert csv_res.status_code == 200
    assert "Request ID" in csv_res.text
    assert req_id in csv_res.text


def test_role_protection(client: TestClient):
    stu_auth = _login(client, "aarav.student@lpu.demo", "Student@123")
    stu_h = {"Authorization": f"Bearer {stu_auth['token']}"}

    # Student cannot create batches or list all users
    assert (
        client.post(
            "/api/batches",
            headers=stu_h,
            json={
                "batch_name": "Unauthorized Batch",
                "hostel_block": "BH-2",
                "machine_no": "WM-01",
                "estimated_completion": "Soon",
            },
        ).status_code
        == 403
    )
    assert client.get("/api/users", headers=stu_h).status_code == 403
