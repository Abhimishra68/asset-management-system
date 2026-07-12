# Chitranshu's Quality Assurance & Audit Notes

## Testing and Verification Guides
Testing covers validation of schema models, endpoint access control, and transaction safety.

### 1. Manual E2E Testing
- End-to-end user workflows are tested by logging in under different roles and tracking UI state updates.
- Real-time page transitions and state re-renders (such as Available -> Allocated) are verified.

### 2. Validation Constraints
- Checked API inputs to prevent conflicts, duplicate bookings, or unauthorized data access.

## Scoped Audit Sweep & Discrepancies
- Audits are generated dynamically based on Location contains string matches.
- Missing and damaged asset records are evaluated, automatically logging issues in the discrepancy view.
- Locking the cycle updates status flags to 'Lost' for verified discrepancies.

## User Privilege Matrix Mapping
- Enforced role segregation mappings:
  - Admin: Setup master organization objects (Depts, Categories, Director promotions).
  - Asset Manager: Registration, physical allocations, transfers/maintenance approvals.
  - Department Head: Booking and requesting departmental resource transfers.
  - Employee: Submitting requests and managing allocated units.

- Documentation: Detail E2E manual walkthrough instructions.

- Documentation: Describe asset audit sweep scoping filters.

- Documentation: Detail auditor staff assignment sync logic.

- Documentation: Describe Verified / Missing checklist controls.

- Documentation: Detail discrepancy reports generation logic.

- Documentation: Describe close audit cycle asset status locks.

- Documentation: Detail user privilege matrix validation cases.

- Documentation: Document maintenance board staged transitions.
