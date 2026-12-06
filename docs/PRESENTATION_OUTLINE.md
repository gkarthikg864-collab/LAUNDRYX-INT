# LAUNDRYX — LPU INT Presentation & Faculty Demo Outline

**Course / Event:** Lovely Professional University (LPU) — Integrated Project (INT)  
**Problem Code:** P21 — *Laundry Day Roulette*  
**Tagline:** *"Every Cloth Accounted For. Every Laundry Day Predictable."*

---

## Slide-by-Slide Presentation Structure

1. **Title & Team Credits**
   - Project Name: LAUNDRYX — Smart Hostel Laundry Management System
   - Team Members: `[Team Member 1 - Reg No]`, `[Team Member 2 - Reg No]`, `[Team Member 3 - Reg No]`
   - Faculty Guide: `[Dr. / Prof. Faculty Name]`
2. **Problem Statement (P21 — Laundry Day Roulette)**
   - Uncertain turnaround times, mixed-up/lost garments, damaged items, opaque manual schedules, zero formal complaint traceability, and weekend peak congestion.
3. **Existing vs Proposed System**
   - Paper registers & verbal desk promises vs. end-to-end digital lifecycle with 8-stage visibility, QR garment tags, capacity-aware scheduling, and audited dispute trails.
4. **System Architecture & Technology Stack**
   - Frontend: React, TypeScript, Vite, Tailwind CSS, Recharts, Framer Motion
   - Backend: FastAPI, Python 3.12, Pydantic v2, SQLite (12 normalized tables)
5. **UI/UX Design System**
   - Commercial SaaS dark-navy glassmorphism preserving the custom LAUNDRYX hostel laundry visual backdrop across Dark, Light, and System themes.
6. **Database Design & Diagrams**
   - ER Diagram, Use Case Diagram, and Data Flow Diagrams (`docs/ARCHITECTURE_DIAGRAMS.md`).
7. **Live Interactive Demonstration (12-Step Faculty Demo Mode)**
   - Trigger **Faculty Demo** directly in the top navigation bar to walk evaluators through all 12 workflow steps:
     1. Student submits laundry request (`LX-2026-XXXX`).
     2. System generates Request ID, Pickup Code, and QR garment tags.
     3. Staff views incoming queue.
     4. Staff creates batch and assigns request.
     5. Staff verifies physical garment counts via Tag Verification.
     6. Batch progresses through Washing -> Drying -> Quality Inspection.
     7. Student tracks live 8-stage timeline & timestamps.
     8. Student submits a Missing-Clothes dispute with evidence support.
     9. Staff investigates and resolves the complaint cleanly.
     10. Request marked Ready for Pickup.
     11. Student & Staff confirm pickup verification code.
     12. Analytics Dashboard (8 Recharts charts) & CSV export reflect updated metrics.
8. **Testing Verification & Academic Integrity**
   - Automated `pytest` API integration verification, TypeScript & Vite production build check, and transparent classification of implemented vs. simulated vs. future field research items.
9. **Limitations & Future Scope**
   - Proposed hardware RFID/barcode scanner integration, LPU UMS SSO, push notifications, and empirical campus pilot testing.
10. **Q&A & Live Repository Links**
    - GitHub Repository: `[Repository URL Placeholder]`
    - Live Demo: `[Deployed URL Placeholder — Not Yet Deployed]`
