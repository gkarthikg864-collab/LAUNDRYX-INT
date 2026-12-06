# LAUNDRYX Architecture, Database, Use Case & Data Flow Diagrams

> **Project:** LAUNDRYX – Smart Hostel Laundry Management System (LPU INT · Problem P21)

---

## 1. System Architecture

```mermaid
flowchart LR
    subgraph Client ["Frontend SPA (React + TypeScript + Tailwind + Vite)"]
        UI["Glassmorphism UI Shell"]
        AuthCtx["Auth & Role Context"]
        DemoCtx["12-Step Guided Demo Engine"]
        Charts["Recharts Analytics (8 Charts)"]
    end

    subgraph API ["Backend REST API (FastAPI + Python 3.12)"]
        AuthRouter["/api/auth"]
        ReqRouter["/api/requests"]
        BatchRouter["/api/batches"]
        ItemRouter["/api/items"]
        CmpRouter["/api/complaints"]
        PickupRouter["/api/pickups"]
        SchedRouter["/api/schedules"]
        AnalyticsRouter["/api/analytics"]
        NotifRouter["/api/notifications"]
    end

    subgraph Storage ["Persistence Layer"]
        DB[("SQLite Database (laundryx.db)")]
        Uploads["Evidence Uploads (/uploads)"]
    end

    UI --> AuthCtx
    UI --> DemoCtx
    UI --> Charts
    Client -- "HTTPS JSON + Bearer Token + Multipart FormData" --> API
    API --> DB
    CmpRouter --> Uploads
```

---

## 2. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    USERS ||--o| STUDENTS : "has profile"
    USERS ||--o| STAFF : "has staff profile"
    USERS ||--o{ SESSIONS : "authenticates"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ LAUNDRY_REQUESTS : "submits"
    SCHEDULE_SLOTS ||--o{ LAUNDRY_REQUESTS : "schedules"
    LAUNDRY_BATCHES ||--o{ LAUNDRY_REQUESTS : "groups"
    STAFF ||--o{ LAUNDRY_BATCHES : "operates"
    LAUNDRY_REQUESTS ||--o{ LAUNDRY_ITEMS : "contains"
    LAUNDRY_BATCHES ||--o{ LAUNDRY_ITEMS : "tracks"
    LAUNDRY_REQUESTS ||--o{ STATUS_HISTORY : "logs"
    LAUNDRY_REQUESTS ||--o| PICKUP_RECORDS : "verifies handover"
    LAUNDRY_REQUESTS ||--o{ COMPLAINTS : "raises dispute"

    USERS {
        string id PK
        string name
        string email UK
        string role
        string theme_preference
        boolean is_active
    }
    STUDENTS {
        string id PK
        string user_id FK
        string registration_no UK
        string hostel_block
        string room_number
    }
    STAFF {
        string id PK
        string user_id FK
        string employee_code UK
        string assigned_zone
        string shift
    }
    LAUNDRY_REQUESTS {
        string id PK
        string student_user_id FK
        string batch_id FK
        string slot_id FK
        string current_stage
        int clothes_count
        int verified_count
        string pickup_code
        boolean is_delayed
    }
    LAUNDRY_ITEMS {
        string id PK
        string request_id FK
        string batch_id FK
        string tag_code
        string verification_status
        int quantity
        int verified_quantity
    }
    LAUNDRY_BATCHES {
        string id PK
        string assigned_staff_id FK
        string machine_no
        string stage
        int capacity_limit
        int total_clothes
    }
    COMPLAINTS {
        string id PK
        string request_id FK
        string category
        string status
        string evidence_image_url
        string resolution_details
    }
    PICKUP_RECORDS {
        string id PK
        string request_id FK
        string pickup_code
        boolean student_confirmed
        boolean staff_verified
        string collected_at
    }
    SCHEDULE_SLOTS {
        string id PK
        string day_of_week
        string slot_label
        int max_capacity
        int booked_count
        boolean is_peak
    }
```

---

## 3. Use Case Diagram

```mermaid
flowchart TB
    Student(["Hostel Student"])
    Staff(["Laundry Service Staff"])
    Admin(["Hostel Warden / System Admin"])

    subgraph LAUNDRYX ["LAUNDRYX Platform"]
        UC1["Sign In / Register / Manage Profile"]
        UC2["Submit Laundry Request & Select Slot"]
        UC3["Track 8-Stage Laundry Progress & QR Tags"]
        UC4["Confirm Pickup Using Verification Code"]
        UC5["Report Missing / Damaged Clothes (+ Photo)"]
        UC6["Create Batches & Assign Incoming Requests"]
        UC7["Verify Garment Tag Counts & Flag Issues"]
        UC8["Update Laundry Stages & Delay Notices"]
        UC9["Investigate & Resolve Disputes"]
        UC10["Verify Handover Pickup Code"]
        UC11["Configure Slot Capacities & Peak Alerts"]
        UC12["Inspect Analytics & Export CSV Reports"]
        UC13["Manage Campus Users & Roles"]
    end

    Student --> UC1
    Student --> UC2
    Student --> UC3
    Student --> UC4
    Student --> UC5

    Staff --> UC1
    Staff --> UC6
    Staff --> UC7
    Staff --> UC8
    Staff --> UC9
    Staff --> UC10
    Staff --> UC11
    Staff --> UC12

    Admin --> UC1
    Admin --> UC9
    Admin --> UC11
    Admin --> UC12
    Admin --> UC13
```

---

## 4. Data Flow Diagrams (DFD)

### Level 0 (Context DFD)

```mermaid
flowchart LR
    Student["Student"] -- "Laundry Request, Pickup Confirmation, Dispute + Evidence" --> Sys(("LAUNDRYX System"))
    Sys -- "Request ID, QR Tags, 8-Stage Timeline, Alerts" --> Student
    Staff["Laundry Staff"] -- "Batch Assignment, Tag Verification, Stage Updates, Resolution" --> Sys
    Sys -- "Incoming Queue, Tag Manifests, Dispute Tickets" --> Staff
    Warden["Hostel Warden / Admin"] -- "Slot Capacity Rules, User Role Updates" --> Sys
    Sys -- "Analytics KPIs, SLA Metrics, CSV Audit Reports" --> Warden
```

### Level 1 (Core Process Decomposition)

```mermaid
flowchart TB
    P1["1.0 Auth & Role Session"] --> D1[("users, students, staff, sessions")]
    P2["2.0 Request & Slot Booking"] --> D2[("laundry_requests, schedule_slots")]
    P2 --> P3["3.0 Garment Tagging & Batching"]
    P3 --> D3[("laundry_items, laundry_batches")]
    P4["4.0 8-Stage Tracking & Notifications"] --> D4[("status_history, notifications")]
    P5["5.0 Dispute & Evidence Resolution"] --> D5[("complaints + /uploads")]
    P6["6.0 Pickup Code Handover"] --> D6[("pickup_records")]
    P7["7.0 Analytics & CSV Aggregation"] --> D2
    P7 --> D3
    P7 --> D5
```
