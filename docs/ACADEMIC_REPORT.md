# LAUNDRYX — Smart Hostel Laundry Management System
## LPU Integrated Project (INT) Academic Project Report (Problem Statement: P21)

---

### Project Metadata & Team Placeholders

| Field | Value |
| :--- | :--- |
| **Project Title** | LAUNDRYX – Smart Hostel Laundry Management System |
| **Problem Code** | P21 – Laundry Day Roulette |
| **Tagline** | *Every Cloth Accounted For. Every Laundry Day Predictable.* |
| **Institution** | Lovely Professional University (LPU), Phagwara, Punjab |
| **Academic Program** | `[Program Name Placeholder, e.g., B.Tech CSE]` |
| **Student Team Members** | `[Student Name 1 — Reg. No: XXXXXXXX]`, `[Student Name 2 — Reg. No: XXXXXXXX]`, `[Student Name 3 — Reg. No: XXXXXXXX]` |
| **Faculty Guide** | `[Faculty Mentor Name, Designation, Department]` |
| **Academic Session** | `[Academic Year / Semester Placeholder]` |

> **Academic Integrity Statement:** This report documents only implemented software behavior, verified automated tests, and architectural designs present in this repository. No fabricated student surveys, field interviews, external user trials, or premature deployment claims are included.

---

## 1. Project Title
**LAUNDRYX – Smart Hostel Laundry Management System** (*"Every Cloth Accounted For. Every Laundry Day Predictable."*)

## 2. Abstract
Campus residential hostels manage high volumes of student laundry every week, frequently relying on manual register entries, informal verbal estimates, and unindexed cloth bundles. As framed in LPU Problem Statement **P21 (Laundry Day Roulette)**, this operational gap leads to unpredictable turnaround times, misplaced or swapped clothes, unrecorded damage, weekend collection bottlenecks, and the absence of a structured grievance resolution loop.

**LAUNDRYX** addresses these gaps through a full-stack web application built with **React, TypeScript, Tailwind CSS, Recharts, FastAPI, and SQLite**. The system provides role-based workspaces for **Hostel Students**, **Laundry Service Staff**, and **Hostel Wardens / Administrators**, supporting request submission, automated Request ID and garment QR-tag generation, machine batch grouping, an 8-stage timestamped tracking timeline, a photo-evidence complaint and dispute resolution center, verification-code pickup handovers, peak-load slot scheduling, and live SQL-backed analytics with CSV export.

## 3. Introduction
Hostel life at large university campuses depends on shared residential services that must operate predictably across thousands of residents. Laundry is one of the most frequent weekly campus workflows, yet manual logbooks fail to track individual garments once clothes leave a student's room. LAUNDRYX digitizes the end-to-end hostel laundry lifecycle into an auditable pipeline where every batch, garment category, slot capacity, handover code, and complaint is persisted relationally and surfaced transparently to all stakeholders.

## 4. Problem Statement
**P21 – Laundry Day Roulette (Domain: Hostel Life and Campus Services):**
Hostel residents face recurring friction across the laundry lifecycle:
1. Uncertain laundry turnaround times without stage visibility.
2. Mixed-up clothes across adjacent rooms and hostel blocks.
3. Lost clothes with no itemized intake count or tag trace.
4. Damaged clothes without pre/post inspection documentation.
5. Unclear collection and delivery schedules.
6. Lack of end-to-end tracking transparency.
7. Absence of a formal, auditable complaint-resolution mechanism.
8. Severe peak laundry congestion during weekends and seasonal periods.

## 5. Background and Context
In multi-block university hostels (`BH-1` through `BH-4`, `GH-1`, `GH-2`), laundry staff process dozens of student bags per shift in shared commercial washers and dryers. Without digital intake manifests or slot capacity caps, weekend mornings overwhelm washing capacity while missing-item disputes become unprovable word-against-word exchanges. LAUNDRYX provides an immediately verifiable software model tailored to campus block-and-room structures.

## 6. Objectives
- Replace unstructured laundry drop-offs with validated digital requests and unique Request IDs (`LX-2026-XXXX`).
- Provide itemized garment tagging (`TAG-XXXX-XX`) with QR label previews and physical intake verification.
- Deliver an 8-stage real-time tracking timeline with timestamps, actor attribution, and delay explanations.
- Equip laundry staff with batch grouping, machine capacity tracking, and filterable work queues.
- Establish an accountable Dispute Center supporting category classification, image evidence upload, investigation notes, and chronological resolution history.
- Mitigate weekend bottlenecks through capacity-aware weekly slot scheduling and off-peak slot suggestions.
- Surface live operational metrics via 8 interactive visualizations and downloadable CSV reports.

## 7. Target Users
1. **Hostel Students:** Submit laundry requests, view slot availability, track garment stages, verify pickups, and raise disputes.
2. **Laundry Service Staff:** Collect requests, build machine batches, verify physical item counts via QR tags, update stages, resolve disputes, and validate pickup handover codes.
3. **Hostel Wardens:** Monitor delayed batches, open disputes, turnaround SLAs, and CSV operational audits (modeled under Administrator oversight and staff views).
4. **System Administrators:** Manage user accounts, role permissions, slot capacity limits, and system-wide analytics.

## 8. Existing System
Traditional hostel laundry operations typically rely on:
- Handwritten paper slips or manual register books at hostel counters.
- Bulk bag collection without per-garment itemization or digital IDs.
- Verbal or notice-board estimates for delivery days.
- Informal ad-hoc complaints without photo evidence or resolution logs.
- Uncapped drop-offs causing sudden weekend backlogs.

## 9. Proposed System
LAUNDRYX introduces a unified digital workflow:
- **Implemented Features:**
  - Full-stack REST API (FastAPI + SQLite across 12 normalized tables).
  - Role-based authentication & session management for Student, Laundry Staff, and Administrator.
  - 20 interactive frontend views matching Overview, Student Services, Operations, Accountability, Analytics, and System modules.
  - Complete CRUD for laundry requests, machine batches, garment verification, complaints (including multipart image upload), pickup handovers, schedules, and notifications.
  - 8 interactive Recharts analytics charts computed live from SQLite plus CSV export.
  - Dark / Light / System persisted themes with full-screen LAUNDRYX backdrop glassmorphism.
  - Interactive 12-step Guided Faculty Demonstration Mode.
- **Simulated Features (Clearly Labeled):**
  - **Authentication Hardening:** Uses salted PBKDF2-HMAC-SHA256 password hashing and SQLite bearer tokens labeled explicitly as an academic prototype (not production-hardened enterprise IAM).
  - **QR Tag Scanning & Hardware Telemetry:** Generates real scannable QR codes (`qrcode.react`) and supports manual/tag-code lookup (`GET /api/items/scan/{tag_code}`), simulating physical handheld barcode/RFID hardware scanners and IoT washer sensors.
  - **Seeded Academic Demonstration Dataset:** Preloads labeled demo accounts (`@lpu.demo`) and sample requests/batches/disputes to demonstrate all workflows immediately.
- **Proposed Future Features:**
  - University Management System (UMS) OAuth/SSO integration, native mobile camera QR scanner, automated WhatsApp/SMS/email gateway alerts, and managed PostgreSQL deployment.
- **Research Still Required:**
  - Empirical usability study with live LPU hostel residents and laundry contractors, SLA turnaround benchmarking across seasonal peak months, and barcode/thermal label durability testing in commercial wash cycles.

## 10. System Requirements
- **Hardware (Development / Demonstration):** Standard dual-core+ laptop/desktop, 4 GB+ RAM, 500 MB free disk space.
- **Software:** Python 3.11+, Node.js 20+, modern Chromium/Firefox/Edge/Safari browser.

## 11. Functional Requirements
1. User registration, sign-in, sign-out, profile editing, password update, and role-protected routing.
2. Laundry request creation, editing, cancellation, and unique ID/pickup-code generation.
3. 8-stage progression (`Request Submitted` -> `Clothes Collected` -> `Tagging and Verification` -> `Washing` -> `Drying` -> `Quality Inspection` -> `Ready for Pickup` -> `Successfully Collected`).
4. Batch creation, request assignment, capacity tracking, and batch-wide stage updates.
5. Itemized inventory registry, QR label preview, and physical verification (`Verified`, `Missing`, `Damaged`).
6. Complaint filing with photo evidence upload and staff investigation/resolution tracking.
7. Dual-side pickup verification (student confirm + staff verification code check).
8. Weekly slot calendar with capacity warnings and alternative slot suggestions.
9. Live analytics charts, date/block filters, CSV export, notifications, and guided demo mode.

## 12. Non-Functional Requirements
- **Usability:** Responsive desktop/tablet/mobile glassmorphism UI with readable contrast in Dark and Light modes.
- **Reliability:** SQLite WAL mode with foreign key enforcement (`PRAGMA foreign_keys = ON`) and transactional commit/rollback.
- **Maintainability:** Modular React pages/contexts and separated FastAPI routers/services/schemas.
- **Portability:** Environment-driven paths/CORS configuration ready for Vercel/Netlify + Render.

## 13. Technology Stack
- **Frontend:** React 18, TypeScript 5, Vite 6, Tailwind CSS 3, Lucide React, Recharts 2, Framer Motion 11, `qrcode.react`.
- **Backend:** Python 3.12, FastAPI, Uvicorn, Pydantic v2, `python-multipart`.
- **Database:** SQLite 3 (local persistent database with PostgreSQL migration path documented).
- **Testing:** `pytest`, FastAPI `TestClient`, TypeScript `tsc`, Vite build verification.

## 14. System Architecture
See [ARCHITECTURE_DIAGRAMS.md](./ARCHITECTURE_DIAGRAMS.md) for the complete multi-tier architecture diagram separating SPA presentation, FastAPI service/router endpoints, and SQLite/uploads persistence.

## 15. Database Design
The relational SQLite schema comprises 12 tables:
1. `users` — accounts, roles (`student`, `staff`, `admin`), theme & notification flags.
2. `students` — registration number, hostel block, room number, preferred slot, plan.
3. `staff` — employee code, assigned wing, shift, designation, duty status.
4. `schedule_slots` — weekly collection windows, capacity limits, peak flags, bookings.
5. `laundry_batches` — machine IDs, assigned operator, capacity limit, totals, stage, delay status.
6. `laundry_requests` — complete request details, 8-stage status, turnaround, pickup code, QR token.
7. `laundry_items` — per-garment item IDs, tag codes, declared vs verified count, JSON audit log.
8. `status_history` — immutable timestamped stage transition records.
9. `complaints` — category, affected count, uploaded evidence URL, status, chronological dispute history.
10. `pickup_records` — verification code, student confirm & staff verification timestamps.
11. `notifications` — user/role targeted alerts with read/unread states.
12. `sessions` — active bearer token expiration records.

## 16. ER Diagram
Included in Mermaid notation inside [ARCHITECTURE_DIAGRAMS.md](./ARCHITECTURE_DIAGRAMS.md#2-entity-relationship-er-diagram).

## 17. Use Case Diagram
Included in Mermaid notation inside [ARCHITECTURE_DIAGRAMS.md](./ARCHITECTURE_DIAGRAMS.md#3-use-case-diagram).

## 18. Data Flow Diagram
Level 0 Context DFD and Level 1 Process Decomposition DFD are included inside [ARCHITECTURE_DIAGRAMS.md](./ARCHITECTURE_DIAGRAMS.md#4-data-flow-diagrams-dfd).

## 19. Application Screenshots
Verified application screenshots captured from live browser testing are stored under `docs/screenshots/`:
- `01-analytics-dashboard.png` — Live Hostel Laundry Analytics Dashboard & frosted-glass UI shell over the LAUNDRYX hostel backdrop
- `02-mobile-navigation.png` — Responsive mobile navigation drawer (`390x844` viewport)

*(Additional views—Login/Registration, Student Dashboard, New Laundry Request, 8-Stage Tracker, Pickup & Delivery, Staff Batches, Tag Verification, Schedule Management, Dispute Center, and Light/Dark Settings—were also verified interactively in Chromium with zero console or network errors.)*

## 20. Implementation Details
- **Frontend Styling:** `frontend/src/index.css` fixes `/assets/laundryx-bg.jpg` with `background-size: cover`, `background-position: center`, `background-attachment: fixed`, layered beneath adaptive navy/icy-light translucent overlays and `backdrop-filter: blur()` glass panels.
- **API Client:** `frontend/src/api/client.ts` injects Bearer tokens, normalizes FastAPI validation errors, and handles both JSON and CSV/multipart responses.
- **Backend Workflows:** `backend/app/services/workflow_service.py` enforces valid 8-stage progression, updates slot occupancy and batch clothes totals dynamically, generates pickup records on `Ready for Pickup`, and dispatches notifications.

## 21. Testing Methodology
1. **Backend Integration Testing (`pytest`):** End-to-end automated tests exercising an isolated temporary SQLite DB for auth/profile persistence, request creation, batch assignment, item tag verification, multipart image complaint upload, dispute resolution, pickup verification, analytics aggregation, CSV export, and role-based `403 Forbidden` enforcement.
2. **Static Type & Bundle Verification:** `tsc -b` strict TypeScript checking and `vite build` production bundling.
3. **Live Full-Stack Browser Verification:** Running live FastAPI (`uvicorn`) + React (`vite`) servers and verifying end-to-end interactive UI workflows, console errors, network responses, theme toggles, and responsive viewports.

## 22. Test Cases and Results
Detailed executed test cases, assertions, and exact observed outcomes are documented in [TESTING_REPORT.md](./TESTING_REPORT.md).

## 23. Limitations
- Uses local SQLite storage and local disk `/uploads` by default; multi-instance cloud hosting requires managed PostgreSQL and object storage (e.g. S3/R2).
- Barcode/QR scanning is demonstrated via printable QR previews and code entry rather than dedicated hardware barcode guns or camera scanning.
- Authentication is designed for academic demonstration and does not include university SSO, MFA, or email OTP verification.
- Field user evaluations with live LPU hostel staff and students have not yet been conducted.

## 24. Future Scope
- Hardware RFID/wash-safe QR tag integration at hostel laundry counters.
- Integration with LPU UMS / campus ID authentication.
- Push/WhatsApp/Email notifications via external messaging providers.
- Predictive weekend peak forecasting trained on historical campus semester calendars.

## 25. Conclusion
LAUNDRYX demonstrates an actionable, full-stack digital architecture resolving the core pain points of Problem Statement P21 (*Laundry Day Roulette*). By linking validated scheduling, itemized garment tagging, transparent 8-stage tracking, verifiable dispute resolution, and live analytics into one cohesive SaaS experience, the platform replaces uncertainty with measurable accountability for every hostel resident and operator.

## 26. References
1. FastAPI Official Documentation — https://fastapi.tiangolo.com/
2. React & TypeScript Documentation — https://react.dev/
3. Tailwind CSS Documentation — https://tailwindcss.com/
4. Recharts Library Documentation — https://recharts.org/
5. SQLite Relational Database Documentation — https://www.sqlite.org/docs.html
6. Lovely Professional University (LPU) Integrated Project Problem Statement P21 — *Laundry Day Roulette*.
