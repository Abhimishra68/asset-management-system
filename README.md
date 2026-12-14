# AssetFlow — Enterprise Asset & Resource Management ERP

A modular full-stack Enterprise Asset & Resource Management monorepo built with **TypeScript**, **NestJS**, **Prisma**, **PostgreSQL**, **React**, **Socket.IO**, **MinIO**, and **Docker Compose**.

## Monorepo Structure

```text
├── packages/shared/   # Shared domain enums, DTO interfaces, and validation utilities (@assetflow/shared)
├── backend/           # NestJS REST & WebSocket API, Prisma ORM, PostgreSQL schema & cron workflows
├── frontend/          # React + Vite + Tailwind CSS SPA with role-based routes and Zustand auth store
├── docs/              # Module notes and collaboration documentation
└── docker-compose.yml # PostgreSQL 16 + MinIO object storage services
```

## Core Backend Modules (`backend/src/modules/`)

| Module | Responsibilities |
|---|---|
| `auth` | Employee signup (locked to `Employee` role), login, JWT access/refresh token rotation, password reset flow |
| `org` | Department hierarchy and asset category management with custom field schemas |
| `assets` | Asset registration with race-safe auto-tagging, status state-machine transitions, allocations, returns, and transfers |
| `bookings` | Bookable resource reservations, overlap detection, DB exclusion safety, and cron status rotation (`Upcoming` → `Ongoing` → `Completed`) |
| `maintenance` | Maintenance request intake, approval, technician assignment, and resolution tracking |
| `audits` | Audit cycle scheduling, auditor assignment, and asset verification recording (`Verified`, `Missing`, `Damaged`) |
| `notifications` | Real-time Socket.IO notification gateway and persistent user notifications |
| `activity-logs` | Actor and entity audit trail recording |
| `analytics` | Operational asset, booking, and utilization metrics |
| `minio` | S3-compatible MinIO object storage integration for asset photos and documents |
| `prisma` | Shared Prisma Client lifecycle and database connection service |

## Tech Stack

- **Backend:** NestJS 10, TypeScript, Prisma ORM, PostgreSQL 16, Socket.IO, JWT, bcrypt, class-validator, MinIO SDK
- **Frontend:** React, Vite, TypeScript, Tailwind CSS, Zustand
- **Infrastructure:** Docker Compose (PostgreSQL 16 + MinIO), npm Workspaces

## Local Setup

### Prerequisites
- Node.js 20+ and npm
- Docker & Docker Compose (for PostgreSQL 16 and MinIO)

### 1. Install Dependencies & Start Infrastructure
```bash
npm install
npm run db:up
```

### 2. Configure Environment & Database
```bash
cp backend/.env.example backend/.env
npm run prisma:generate --workspace=backend
npm run prisma:migrate --workspace=backend
```

### 3. Run Development Servers
```bash
# Terminal 1 — NestJS API
npm run backend:dev

# Terminal 2 — React Frontend
npm run frontend:dev
```

## Running Tests & Build

```bash
# Backend unit tests (mocked Prisma, no running database required)
npm test --workspace=backend

# Backend TypeScript build
npm run build --workspace=backend
```
