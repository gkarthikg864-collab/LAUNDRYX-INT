# LAUNDRYX Testing Methodology, Test Cases & Verification Report

> **Project:** LAUNDRYX – Smart Hostel Laundry Management System (LPU INT · P21)  
> **Academic Integrity Notice:** Only automated tests, build checks, and live browser verifications actually executed in this repository are reported below.

---

## 1. Testing Methodology

1. **Automated Backend Integration Testing (`pytest` + `FastAPI TestClient`):**
   - Executed against an isolated temporary SQLite database (`tmp_path`) per test case to verify schema creation, seed initialization, REST contracts, file uploads, state mutations, and authorization boundaries.
2. **TypeScript Static Checking & Vite Production Bundling:**
   - Verified strict TypeScript compilation (`tsc -b`) and Rollup/Vite production bundle generation (`vite build`) into `frontend/dist/`.
3. **Full-Stack Live Browser Verification (`http://localhost:5173/` + `http://127.0.0.1:8000`):**
   - Verified rendered glassmorphism UI, LAUNDRYX background asset loading (`/assets/laundryx-bg.jpg`), Student/Staff/Admin interactive workflows, Recharts visualizations, Light/Dark theme switching, 12-step Guided Faculty Demo Mode, Reset Demo, and mobile responsive viewport (`390x844`), inspecting console and network logs.

---

## 2. Backend Integration Test Cases (`backend/tests/test_api.py`)

| Test ID | Test Case Name | Scope Verified | Status |
| :--- | :--- | :--- | :--- |
| `TC-BE-01` | `test_health_and_demo_accounts` | `/api/health` returns `LAUNDRYX` status; `/api/auth/demo-accounts` exposes labeled academic accounts. | **PASSED** |
| `TC-BE-02` | `test_register_login_and_profile_update` | Student registration (`201`), Bearer token `/api/auth/me` profile check, `/api/auth/profile` persistence (`room_number`, `theme_preference`). | **PASSED** |
| `TC-BE-03` | `test_full_laundry_lifecycle_and_complaint_workflow` | Request creation (`LX-2026-xxxx`) with 2 items, batch creation & assignment, tag verification (`Missing`), batch stage update, multipart PNG complaint upload (`/uploads/...`), staff dispute resolution, `Ready for Pickup` sync, pickup verification code handover, SQL analytics counts, and CSV export. | **PASSED** |
| `TC-BE-04` | `test_role_protection` | Enforces `403 Forbidden` when Student attempts staff batch creation (`POST /api/batches`) or admin user directory (`GET /api/users`). | **PASSED** |

---

## 3. End-to-End Browser Verification Checklist

| Area | Verification Steps Executed Live | Outcome |
| :--- | :--- | :--- |
| **Background & Auth** | Verified `/assets/laundryx-bg.jpg` loaded (`HTTP 200`), zero broken images, frosted-glass login card rendered cleanly over LAUNDRYX backdrop. | **PASS** |
| **Student Dashboard & Request** | Signed in as `aarav.student@lpu.demo`; verified 5 KPI cards, active table, schedule cards, and notifications; submitted new request (`LX-2026-1011`, pickup code `LX-3460`) and verified 8-stage timeline & QR preview. | **PASS** |
| **Dispute & Resolution** | Submitted complaint (`CMP-2026-305`), switched to staff (`rajesh.staff@lpu.demo`), filtered batches (`Pending`, `Processing`, `Delayed`, `Ready`, `Completed`, `Disputed`), verified garment tag (`TAG-1011-01`), resolved dispute, and confirmed entry in Resolution History. | **PASS** |
| **Analytics & Demo Mode** | Signed in as Admin (`admin@lpu.demo`), verified all 8 Recharts charts rendered cleanly; activated `Faculty Demo` (`Step 1 / 12`) and ran `Reset Demo` back to baseline. | **PASS** |
| **Theme & Contrast Polish** | Caught low-contrast Light mode form labels during initial pass; fixed `index.html` body text color + `index.css` light label rules + `KpiCard.tsx` wrapping; re-verified crisp contrast in Light mode and zero KPI truncation at `1280x800`. | **PASS** |
| **Responsive Mobile (`390x844`)** | Confirmed vertical card stacking, zero horizontal overflow, and functional mobile navigation drawer. | **PASS** |
| **Console & Network** | Verified `0` console errors and `0` failed network requests during live testing. | **PASS** |
