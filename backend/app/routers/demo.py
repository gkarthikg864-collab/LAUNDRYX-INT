"""Guided Hackathon / Faculty Demonstration workflow endpoints."""

from fastapi import APIRouter, Depends

from app.database import db_session
from app.seed import seed_database
from app.services.auth_service import get_current_user

router = APIRouter(prefix="/demo", tags=["Demonstration Mode"])


@router.get("/status")
def get_demo_status():
    return {
        "demo_mode": True,
        "disclaimer": (
            "All demonstration steps execute against live SQLite records tagged as academic "
            "demonstration workflows for LPU INT P21 evaluation."
        ),
        "steps": [
            {"step": 1, "title": "Student Submits Laundry Request", "role": "student"},
            {"step": 2, "title": "Unique Request ID & QR Tag Generated", "role": "student"},
            {"step": 3, "title": "Staff Receives Incoming Request", "role": "staff"},
            {"step": 4, "title": "Staff Creates Batch & Assigns Request", "role": "staff"},
            {"step": 5, "title": "Clothes Tagged & Item Count Verified", "role": "staff"},
            {"step": 6, "title": "Batch Progressed Through Washing & Drying", "role": "staff"},
            {"step": 7, "title": "Student Inspects 8-Stage Progress Timeline", "role": "student"},
            {"step": 8, "title": "Student Submits Missing-Clothes Complaint", "role": "student"},
            {"step": 9, "title": "Staff Investigates & Resolves Dispute", "role": "staff"},
            {"step": 10, "title": "Laundry Marked Ready for Pickup", "role": "staff"},
            {"step": 11, "title": "Student & Staff Confirm Pickup Code", "role": "student"},
            {"step": 12, "title": "Dashboard Analytics & CSV Metrics Update", "role": "admin"},
        ],
    }


@router.post("/reset")
def reset_demo_database(current_user: dict = Depends(get_current_user)):
    with db_session() as conn:
        seed_database(conn, force_reset=True)
    return {
        "message": "Demonstration database restored to clean baseline.",
        "demo_mode": True,
    }
