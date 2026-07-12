# Siddharth's Technical Design Notes

## Core ERP Architecture
The AssetFlow platform is designed as an N-tier system separating presentation, business logic, and data storage.

### 1. Presentation Layer (Vite + React)
- Uses components, state containers, and context wrappers to manage sessions.
- Routing is secured using a `ProtectedRoute` component that evaluates role access claims embedded in the JWT.

### 2. Service Layer (NestJS)
- Business logic is isolated inside domain modules (`assets`, `bookings`, `audits`, `maintenance`, `org`).
- Each module exposes controllers and invokes injected services containing database queries.

### 3. Data Tier (Neon Serverless PostgreSQL)
- Prisma client handles connection pooling and acts as the query builder.
- Cold start connection resilience is enhanced via transaction timeouts.
