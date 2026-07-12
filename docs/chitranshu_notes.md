# Chitranshu's Quality Assurance & Audit Notes

## Testing and Verification Guides
Testing covers validation of schema models, endpoint access control, and transaction safety.

### 1. Manual E2E Testing
- End-to-end user workflows are tested by logging in under different roles and tracking UI state updates.
- Real-time page transitions and state re-renders (such as Available -> Allocated) are verified.

### 2. Validation Constraints
- Checked API inputs to prevent conflicts, duplicate bookings, or unauthorized data access.
