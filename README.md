# AssetFlow — Enterprise Asset & Resource Management ERP

A modular full-stack Enterprise Asset & Resource Management monorepo built with **TypeScript**, **NestJS**, **Prisma**, **PostgreSQL**, **React**, **Recharts**, **Socket.IO**, **MinIO**, and **Docker Compose**.

---

## Screenshots

| System Overview Dashboard (RBAC + Alerts) | Asset Repository (2,000+ Tracked Assets) |
| :---: | :---: |
| ![Dashboard Overview](docs/screenshots/assetflow-dashboard.png) | ![Asset Directory](docs/screenshots/assetflow-assets.png) |

| Operational Analytics (Recharts) | Resource Bookings (Overlap Validation) |
| :---: | :---: |
| ![Operational Analytics](docs/screenshots/assetflow-analytics.png) | ![Resource Bookings](docs/screenshots/assetflow-bookings.png) |

| Maintenance Workflows | Role-Based Authentication |
| :---: | :---: |
| ![Maintenance Requests](docs/screenshots/assetflow-maintenance.png) | ![Login Screen](docs/screenshots/assetflow-login.png) |

---

## System Architecture & Flow

```mermaid
flowchart LR
    UI[React 18 + Vite + Tailwind SPA<br/>Zustand Auth + TanStack Query + Recharts] <-->|REST /api + JWT Bearer| API[NestJS 10 Modular API<br/>11 Domain Modules + Guards]
    UI <-->|Socket.IO Alerts| WS[Notifications Gateway]
    API <--> ORM[Prisma ORM<br/>13 Models + State Machines]
    ORM <--> PG[(PostgreSQL 16/18)]
    API -->|Asset Media| S3[(MinIO S3 Storage<br/>with local fallback)]
    API -->|Scheduled Cron| CRON[Booking Status Rotation<br/>Upcoming → Ongoing → Completed]
```

## Monorepo Structure

```text
├── packages/shared/   # Shared domain enums, DTO interfaces, and validation utilities (@assetflow/shared)
├── backend/           # NestJS REST & WebSocket API, Prisma ORM, PostgreSQL schema, seed & cron workflows
├── frontend/          # React + Vite + Tailwind CSS SPA with role-based routes, Recharts, and Zustand store
├── docs/              # Module notes and verified UI screenshots
└── docker-compose.yml # PostgreSQL 16 + MinIO object storage services
```

## Core Backend Modules (`backend/src/modules/`)

| Module | Responsibilities |
|---|---|
| `auth` | Employee signup (locked to `Employee` role), login, JWT access/refresh token rotation, password reset flow |
| `org` | Department hierarchy, employee directory/promotion, and asset category management with custom field schemas |
| `assets` | Asset registration with race-safe auto-tagging (`AF-XXXX`), status state-machine transitions, allocations, returns, and transfers |
| `bookings` | Bookable resource reservations, overlap detection, DB exclusion safety, and cron status rotation (`Upcoming` → `Ongoing` → `Completed`) |
| `maintenance` | Maintenance request intake, approval, technician assignment, and resolution tracking |
| `audits` | Audit cycle scheduling, auditor assignment, and asset verification recording (`Verified`, `Missing`, `Damaged`) |
| `notifications` | Real-time Socket.IO notification gateway and persistent user notifications |
| `activity-logs` | Actor and entity audit trail recording |
| `analytics` | Operational asset utilization, category maintenance distribution, division allocations, and peak booking hours |
| `minio` | S3-compatible MinIO object storage integration for asset photos and documents (graceful local fallback) |
| `prisma` | Shared Prisma Client lifecycle and database connection service |

## Tech Stack

- **Backend:** NestJS 10, TypeScript, Prisma ORM, PostgreSQL, Socket.IO, JWT, bcrypt, class-validator, MinIO SDK
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, Zustand, TanStack Query & Table, Recharts, Radix UI
- **Infrastructure & Testing:** Docker Compose (PostgreSQL + MinIO), npm Workspaces, Jest + ts-jest

## Local Setup

### Prerequisites
- Node.js 20+ and npm
- PostgreSQL 16+ (or Docker & Docker Compose for PostgreSQL + MinIO)

### 1. Install Dependencies & Start Infrastructure
```bash
npm install
npm run db:up
```

### 2. Configure Environment, Schema & Seed Data
```bash
cp backend/.env.example backend/.env
npm run prisma:generate --workspace=backend
npx prisma db push --schema=backend/prisma/schema.prisma
npx ts-node backend/prisma/seed.ts
```

> **Seeded Demo Admin Account:** `admin@company.com` / `password123` (seeds 50 departments, 200 employees, 2,000 assets, 500 allocations, 300 bookings, and 100 maintenance requests).

### 3. Run Development Servers
```bash
# Terminal 1 — NestJS API (http://localhost:3000)
npm run backend:dev

# Terminal 2 — React Frontend (http://localhost:5173)
npm run frontend:dev
```

## Running Tests & Production Builds

```bash
# Backend unit tests (3 suites, 14 tests — mocked Prisma, no running DB required)
npm test --workspace=backend

# Backend TypeScript build
npm run build --workspace=backend

# Frontend TypeScript check & Vite production bundle
npm run build --workspace=frontend
```
