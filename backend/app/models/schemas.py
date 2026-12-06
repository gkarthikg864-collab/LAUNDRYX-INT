"""Pydantic request and response schemas for LAUNDRYX."""

from typing import Literal, Optional
from pydantic import BaseModel, Field


RoleType = Literal["student", "staff", "admin"]
ThemeType = Literal["dark", "light", "system"]


class UserPublic(BaseModel):
    id: str
    name: str
    email: str
    role: RoleType
    phone: str = ""
    avatar_initials: str
    theme_preference: ThemeType = "dark"
    notify_email: bool = True
    notify_stage: bool = True
    notify_pickup: bool = True
    notify_dispute: bool = True
    is_active: bool = True
    is_demo: bool = False
    created_at: str
    # Role-specific details
    registration_no: Optional[str] = None
    hostel_block: Optional[str] = None
    room_number: Optional[str] = None
    preferred_slot: Optional[str] = None
    laundry_plan: Optional[str] = None
    employee_code: Optional[str] = None
    assigned_zone: Optional[str] = None
    shift: Optional[str] = None
    designation: Optional[str] = None
    is_on_duty: Optional[bool] = None


class LoginPayload(BaseModel):
    email: str = Field(..., min_length=3)
    password: str = Field(..., min_length=3)


class RegisterPayload(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=4, max_length=120)
    password: str = Field(..., min_length=6, max_length=100)
    role: RoleType = "student"
    phone: str = Field(default="", max_length=20)
    registration_no: str = Field(default="", max_length=30)
    hostel_block: str = Field(default="BH-1", max_length=30)
    room_number: str = Field(default="A-101", max_length=20)
    preferred_slot: str = Field(default="08:00 AM - 10:00 AM", max_length=50)


class AuthResponse(BaseModel):
    token: str
    user: UserPublic
    auth_notice: str = (
        "Academic prototype session authentication (not hardened for production use)."
    )


class ProfileUpdatePayload(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    hostel_block: Optional[str] = Field(default=None, max_length=30)
    room_number: Optional[str] = Field(default=None, max_length=20)
    preferred_slot: Optional[str] = Field(default=None, max_length=50)
    theme_preference: Optional[ThemeType] = None
    notify_email: Optional[bool] = None
    notify_stage: Optional[bool] = None
    notify_pickup: Optional[bool] = None
    notify_dispute: Optional[bool] = None


class PasswordChangePayload(BaseModel):
    current_password: str = Field(..., min_length=3)
    new_password: str = Field(..., min_length=6, max_length=100)


class UserAdminUpdatePayload(BaseModel):
    role: Optional[RoleType] = None
    is_active: Optional[bool] = None
    hostel_block: Optional[str] = None
    assigned_zone: Optional[str] = None
    shift: Optional[str] = None
    is_on_duty: Optional[bool] = None


class RequestItemDraft(BaseModel):
    item_name: str = Field(..., min_length=2, max_length=80)
    clothing_category: str = Field(..., min_length=2, max_length=50)
    quantity: int = Field(..., ge=1, le=50)


class LaundryRequestCreate(BaseModel):
    student_name: str = Field(..., min_length=2, max_length=100)
    student_id: str = Field(..., min_length=3, max_length=40)
    hostel_block: str = Field(..., min_length=2, max_length=30)
    room_number: str = Field(..., min_length=1, max_length=20)
    contact_number: str = Field(..., min_length=7, max_length=20)
    laundry_category: str = Field(..., min_length=2, max_length=60)
    clothes_count: int = Field(..., ge=1, le=60)
    special_instructions: str = Field(default="", max_length=500)
    collection_date: str = Field(..., min_length=8, max_length=30)
    preferred_slot: str = Field(..., min_length=3, max_length=60)
    slot_id: Optional[str] = None
    items: list[RequestItemDraft] = Field(default_factory=list)


class LaundryRequestUpdate(BaseModel):
    hostel_block: Optional[str] = None
    room_number: Optional[str] = None
    contact_number: Optional[str] = None
    laundry_category: Optional[str] = None
    clothes_count: Optional[int] = Field(default=None, ge=1, le=60)
    special_instructions: Optional[str] = None
    collection_date: Optional[str] = None
    preferred_slot: Optional[str] = None


class StageUpdatePayload(BaseModel):
    stage: str = Field(..., min_length=2, max_length=60)
    note: str = Field(default="", max_length=400)
    is_delayed: Optional[bool] = None
    delay_reason: Optional[str] = Field(default=None, max_length=300)
    verified_count: Optional[int] = Field(default=None, ge=0, le=100)


class ItemIssueFlagPayload(BaseModel):
    issue_type: Literal["missing", "damaged"]
    item_id: Optional[str] = None
    description: str = Field(..., min_length=3, max_length=400)
    affected_count: int = Field(default=1, ge=1, le=50)


class BatchCreatePayload(BaseModel):
    batch_name: str = Field(..., min_length=3, max_length=100)
    hostel_block: str = Field(..., min_length=2, max_length=40)
    machine_no: str = Field(..., min_length=2, max_length=30)
    assigned_staff_id: Optional[str] = None
    capacity_limit: int = Field(default=80, ge=10, le=300)
    estimated_completion: str = Field(..., min_length=4, max_length=60)
    request_ids: list[str] = Field(default_factory=list)


class BatchAssignPayload(BaseModel):
    request_ids: list[str] = Field(..., min_length=1)


class BatchStageUpdatePayload(BaseModel):
    stage: str = Field(..., min_length=2, max_length=60)
    note: str = Field(default="", max_length=400)
    is_delayed: Optional[bool] = None
    delay_reason: Optional[str] = None


class ItemVerifyPayload(BaseModel):
    verified_quantity: int = Field(..., ge=0, le=100)
    verification_status: Literal["Pending", "Verified", "Missing", "Damaged"]
    condition_notes: str = Field(default="", max_length=300)


class ComplaintUpdatePayload(BaseModel):
    status: Optional[
        Literal["Open", "Under Investigation", "Action Taken", "Resolved", "Closed"]
    ] = None
    investigation_notes: Optional[str] = Field(default=None, max_length=800)
    resolution_details: Optional[str] = Field(default=None, max_length=800)
    assigned_staff_id: Optional[str] = None
    note: str = Field(default="", max_length=400)


class PickupVerifyPayload(BaseModel):
    pickup_code: str = Field(..., min_length=4, max_length=20)
    handover_notes: str = Field(default="", max_length=300)


class ScheduleSlotUpdatePayload(BaseModel):
    max_capacity: Optional[int] = Field(default=None, ge=2, le=50)
    estimated_turnaround_hours: Optional[int] = Field(default=None, ge=6, le=96)
    is_peak: Optional[bool] = None
    status: Optional[Literal["Available", "Filling Fast", "Full", "Paused"]] = None
