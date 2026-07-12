# Anand's Technical Integration Notes

## API Routing & Controller Mapping
The backend REST APIs are structured logically by feature namespaces.

### 1. Authentication (`/auth`)
- `/auth/signup` (POST): Accepts email, name, password, creates default Employee role.
- `/auth/login` (POST): Returns access tokens and refresh tokens.

### 2. Organization Management (`/org`)
- `/org/departments` (GET, POST, PUT): Administers department structures and department heads.
- `/org/categories` (GET, POST, PUT): Manages categories and their JSON custom schema definitions.

## WebSocket Connection & Events
- Real-time alerts utilize Socket.io gateway handlers.
- Clients subscribe to room identifiers formatted as `user-<userId>` upon session initiation.
- Events like `allocation_created`, `transfer_requested`, and `transfer_approved` are pushed to targets.

## MinIO Storage & Fallback Integration
- The file upload system connects to local MinIO endpoints via the S3 JS SDK client.
- When MinIO is unavailable, the fallback logic handles returns seamlessly with local url string mocks.

- Documentation: Describe auth controllers endpoints schema.

- Documentation: Describe org setup tabs navigation flow.

- Documentation: Detail category dynamic layout generation.

- Documentation: Detail Socket.io event dispatch routines.

- Documentation: Describe WebSocket user room registration logic.

- Documentation: Detail MinIO mock S3 endpoint configuration.

- Documentation: Document S3 upload fallback behavior.

- Documentation: Detail environment variables configuration map.
