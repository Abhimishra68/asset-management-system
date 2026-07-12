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

## Data Dictionary and Constraints
- **AssetTag Format**: `AF-\d{4}` (e.g. AF-0001) generated incrementally using sequential count checks to guarantee unique identifiers.
- **Role Scoping**: Enforced via `@Roles(Role.Admin, Role.AssetManager, Role.DepartmentHead)` at the router level.

## Allocation Conflicts and Prevention Rules
- Allocation checks perform queries checking for active statuses.
- Double-allocation is explicitly prevented by checking that status is 'Available' prior to execution.

- Documentation: Detail role privileges for Admin level users.

- Documentation: Describe Asset status workflow transitions.

- Documentation: Detail custom schema attributes mapping logic.

- Documentation: Detail asset tag generation sequence.

- Documentation: Describe allocation conflict rules implementation.

- Documentation: Describe expected return date math constraints.

- Documentation: Detail database index optimization rules.

- Documentation: Document Neon transaction pooling setups.
