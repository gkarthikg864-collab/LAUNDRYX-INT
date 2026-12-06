# LAUNDRYX — Smart Hostel Laundry Management System

> **"Every Cloth Accounted For. Every Laundry Day Predictable."**  
> **Lovely Professional University (LPU) Integrated Project (INT) · Problem Statement P21 (*Laundry Day Roulette*)**

LAUNDRYX is a full-stack hostel laundry operations and accountability platform designed for hostel students, laundry service staff, hostel wardens, and campus administrators. It replaces manual paper registers and uncertain turnaround schedules with transparent 8-stage garment tracking, itemized QR tag verification, capacity-aware slot scheduling, photo-evidence dispute resolution, and live operational analytics.

---

## Live Demo & Repository Links

- **Live Demo URL:** `[Deployment Pending — Placeholder: https://laundryx-lpu.vercel.app]`
- **Backend API URL:** `[Deployment Pending — Placeholder: https://laundryx-api.onrender.com/api]`
- **Repository Description:** `LAUNDRYX (LPU INT P21) — Full-stack Smart Hostel Laundry Management System with React, TypeScript, Tailwind CSS, Recharts, FastAPI, and SQLite.`

---

## Core Features

### Student Services
- **Role-Based Auth & Demo Accounts:** Student, Laundry Staff, and Administrator login/registration with clearly labeled academic prototype demo accounts.
- **Student Dashboard:** Live KPIs (*Total Requests*, *Currently Processing*, *Ready for Pickup*, *Completed Orders*, *Open Complaints*), active order progress, schedules, and notifications.
- **New Laundry Request:** Validated request submission with hostel block/room details, garment manifest builder, unique Request ID (`LX-2026-XXXX`), Pickup Code, and peak-load slot warnings.
- **8-Stage Smart Clothes Tracker:** Visual progress timeline (`Request Submitted` -> `Clothes Collected` -> `Tagging and Verification` -> `Washing` -> `Drying` -> `Quality Inspection` -> `Ready for Pickup` -> `Successfully Collected`) with timestamps, delay flags, mock QR labels, and quick missing/damaged reporting.
- **Pickup & Delivery Verification:** Ready-for-pickup queue with dual student confirmation and staff verification code matching.

### Laundry Operations & Accountability
- **Staff Batch Management:** Group incoming student requests into machine batches (`WM-01`..`WM-06`), track capacity limits, filter queues (`Pending`, `Processing`, `Delayed`, `Ready`, `Completed`, `Disputed`), and update stages.
- **Inventory & QR Tag Verification:** Unique garment item IDs (`ITM-xxxx`), tag scan simulator (`TAG-xxxx-xx`), printable QR label previews (`qrcode.react`), and item audit history.
- **Smart Weekly Scheduling:** 7-day collection slots with peak-load advisories, capacity gauges, and off-peak slot recommendations.
- **Complaint & Dispute Center:** Categorized issue reporting (`Missing clothes`, `Damaged clothes`, `Wrong clothes returned`, `Delayed delivery`, `Incorrect quantity`) with image evidence upload, staff investigation notes, and chronological Resolution History.
- **Live Analytics & CSV Export:** 8 interactive Recharts visualizations computed dynamically from SQLite plus filtered CSV export.
- **Guided Faculty Demo Mode:** Built-in 12-step interactive presentation controller walking evaluators across the full student-to-staff-to-analytics lifecycle.

---

## Screenshots

Verified screenshots captured from the live running application are stored in [`docs/screenshots/`](docs/screenshots/):
- `docs/screenshots/01-analytics-dashboard.png` — Live Hostel Laundry Analytics Dashboard & glassmorphism layout over the LAUNDRYX backdrop
- `docs/screenshots/02-mobile-navigation.png` — Responsive mobile glassmorphism navigation drawer (`390x844` viewport)

![LAUNDRYX Analytics Dashboard](docs/screenshots/01-analytics-dashboard.png)

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite 6, Tailwind CSS, Lucide React, Recharts, Framer Motion, `qrcode.react`
- **Backend:** FastAPI, Python 3.12, Pydantic v2, Uvicorn
- **Database:** SQLite 3 (12 relational tables with foreign keys and WAL mode; Render persistent disk / PostgreSQL migration documented)

---

## Quick Local Setup

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1   # Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

### Demo Credentials (Academic Prototype)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Student (BH-2)** | `aarav.student@lpu.demo` | `Student@123` |
| **Student (GH-1)** | `priya.student@lpu.demo` | `Student@123` |
| **Laundry Staff** | `rajesh.staff@lpu.demo` | `Staff@123` |
| **Administrator / Warden** | `admin@lpu.demo` | `Admin@123` |

---

## Documentation Package

- [Academic Project Report (26 Sections)](docs/ACADEMIC_REPORT.md)
- [Architecture, ER, Use Case & Data Flow Diagrams](docs/ARCHITECTURE_DIAGRAMS.md)
- [REST API Documentation](docs/API_DOCUMENTATION.md)
- [Installation & Deployment Guide](docs/INSTALLATION_GUIDE.md)
- [Testing Methodology & Results](docs/TESTING_REPORT.md)
- [LPU INT Presentation Outline](docs/PRESENTATION_OUTLINE.md)

---

## Academic Integrity Notice

This project is an academic Integrated Project (INT) prototype built for LPU Problem Statement P21. Authentication is simulated for demonstration convenience, QR scanning uses mock tag previews/code lookups, and no fabricated student surveys or field testing claims are made.
