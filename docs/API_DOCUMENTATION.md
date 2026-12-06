# LAUNDRYX REST API Documentation

**Base URL (Local):** `http://127.0.0.1:8000/api`  
**Interactive OpenAPI Docs:** `http://127.0.0.1:8000/docs`

> **Authentication Header:** Protected endpoints expect `Authorization: Bearer <token>` issued by `/api/auth/login` or `/api/auth/register`.  
> **Academic Prototype Notice:** Session authentication uses SQLite-persisted bearer tokens and salted PBKDF2 hashes for academic demonstration purposes.

---

## 1. Health & Demo Utility

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check returning app title, tagline, and project code (`P21`). |
| `GET` | `/api/demo/status` | Public | Lists the 12 Guided Faculty Demonstration workflow steps. |
| `POST` | `/api/demo/reset` | Bearer | Resets the SQLite database to the clean academic demonstration baseline. |

## 2. Authentication & Profile (`/api/auth`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/auth/demo-accounts` | Public | Returns clearly labeled academic prototype demo accounts. |
| `POST` | `/api/auth/login` | Public | Authenticates email + password and issues a Bearer session token. |
| `POST` | `/api/auth/register` | Public | Registers a Student, Laundry Staff, or Administrator account. |
| `POST` | `/api/auth/logout` | Bearer | Invalidates the current session token. |
| `GET` | `/api/auth/me` | Bearer | Returns the authenticated user and role profile. |
| `PUT` | `/api/auth/profile` | Bearer | Updates name, phone, hostel block, room, theme, and notification flags. |
| `PUT` | `/api/auth/password` | Bearer | Changes password after verifying current password. |

## 3. Laundry Requests & Tracking (`/api/requests`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/requests` | Bearer | Lists requests (`student` sees own; `staff`/`admin` see all) with stage/status/search filters. |
| `POST` | `/api/requests` | Bearer | Creates a new request, generates `LX-2026-XXXX`, pickup code, garment tags, and notifications. |
| `GET` | `/api/requests/{request_id}` | Bearer | Returns enriched request details with `status_history`, `items`, and `pickup_record`. |
| `PUT` | `/api/requests/{request_id}` | Bearer | Updates request instructions or item count while still pending collection. |
| `DELETE` | `/api/requests/{request_id}` | Bearer | Cancels a request still in `Request Submitted`. |
| `POST` | `/api/requests/{request_id}/stage` | Staff/Admin | Advances stage across the 8-stage pipeline with optional delay flag & notes. |
| `POST` | `/api/requests/{request_id}/flag-issue` | Bearer | Flags missing or damaged items and automatically opens a Complaint ticket. |

## 4. Laundry Batches (`/api/batches`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/batches` | Bearer | Lists all machine batches and assigned requests. |
| `POST` | `/api/batches` | Staff/Admin | Creates a new batch (`BCH-2026-XXX`) with machine ID and capacity limit. |
| `POST` | `/api/batches/{batch_id}/assign` | Staff/Admin | Assigns selected requests to the batch and advances pending items to `Clothes Collected`. |
| `POST` | `/api/batches/{batch_id}/stage` | Staff/Admin | Updates stage/delay across the batch and all active requests inside it. |

## 5. Inventory & Garment Tagging (`/api/items`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/items` | Bearer | Lists garment items with `status_filter`, `batch_id`, and `search`. |
| `GET` | `/api/items/scan/{tag_code}` | Bearer | Looks up an item by QR tag (`TAG-xxxx-xx`) or Item ID (`ITM-xxxx`). |
| `PUT` | `/api/items/{item_id}/verify` | Staff/Admin | Commits verified quantity, verification status (`Verified`, `Missing`, `Damaged`), and audit history. |

## 6. Complaints & Disputes (`/api/complaints`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/complaints` | Bearer | Lists complaints (`ALL`, `ACTIVE`, `RESOLVED_HISTORY`) and categories. |
| `POST` | `/api/complaints` | Bearer | Multipart form submission supporting optional `evidence_image` upload (`.png/.jpg/.webp/.gif`, max 5 MB). |
| `PUT` | `/api/complaints/{complaint_id}` | Staff/Admin | Updates status, investigation notes, resolution details, and chronological dispute trail. |

## 7. Pickup & Delivery (`/api/pickups`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/pickups` | Bearer | Lists ready-for-pickup and completed handover records. |
| `POST` | `/api/pickups/{request_id}/student-confirm` | Bearer | Student confirms receipt of their laundry order. |
| `POST` | `/api/pickups/{request_id}/staff-verify` | Staff/Admin | Staff verifies matching pickup code and completes final `Successfully Collected` handover. |

## 8. Schedules, Analytics, Notifications & Users

- `GET /api/schedules`, `GET /api/schedules/suggestions`, `PUT /api/schedules/{slot_id}`
- `GET /api/analytics` (8 live chart datasets), `GET /api/analytics/export` (`text/csv` download)
- `GET /api/notifications`, `PUT /api/notifications/{id}/read`, `PUT /api/notifications/read-all`
- `GET /api/users`, `GET /api/users/staff`, `PUT /api/users/{user_id}`
