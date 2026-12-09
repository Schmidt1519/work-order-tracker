# Data Model
 
Spec for the timed build. Claude generates the Zod schemas (`src/schemas/`, per CLAUDE.md)
and the TypeScript types derived from them (`src/lib/types.ts`) from this file. If anything here conflicts
with docs/BRIEF.md, the brief wins: flag the conflict, don't silently pick one.
 
Mirrors the Part 3 tables (work_orders, technicians, audit_entries).
 
## Conventions
- Dates without a time (created, due, completed): `YYYY-MM-DD` strings. No Date objects
  in stored data, to avoid timezone shifts.
- Timestamps (audit entries): ISO 8601 strings in UTC, e.g. `2026-12-09T16:41:00Z`.
- `null` means "no value". Never use empty strings for missing data.
 
## Enums
| Name | Values |
|---|---|
| Status | `New`, `Scheduled`, `In Progress`, `Completed`, `Cancelled` |
| Priority | `Low`, `Medium`, `High` |
| Role | `dispatcher`, `technician`, `admin` |
 
Stored values use exactly this spelling and case.
 
## WorkOrder
| Field | Type | Required | Notes |
|---|---|---|---|
| id | string | yes | Unique. Keeps the source ID format, e.g. `WO-1001` |
| technicianId | string \| null | no | References Technician.id. Required before Completed |
| customer | string | yes | |
| town | string | yes | |
| issue | string | yes | |
| priority | Priority \| null | form: yes | Nullable when stored (imported rows are flagged); required on the form |
| status | Status | yes | Changes only through `src/lib/status.ts` |
| createdOn | date | yes | |
| dueOn | date | yes | |
| completedOn | date \| null | no | Set when the status changes to Completed in the app |
| lastModifiedDate | timestamp | yes | Set to the time of every action, including the import |
 
Derived, never stored: `isPastDue`, `daysOpen`.
 
## Technician
| Field | Type | Required | Notes |
|---|---|---|---|
| id | string | yes | Generated |
| name | string | yes | As it appears in the CSV `assigned_to` column |
| active | boolean | yes | Default true |
 
Assumption: the CSV only contains names, so the technician list is built from the
distinct `assigned_to` values. In a real system technicians would be rows in a
`users` table with a `role`, which Part 3's `technicians.role` column suggests.
 
## AuditEntry
| Field | Type | Required | Notes |
|---|---|---|---|
| id | string | yes | Generated |
| workOrderId | string | yes | |
| actor | string | yes | Current user's role/name, or `system:import` for imported data |
| field | string | yes | e.g. `status`, `technicianId`, `dueOn` |
| oldValue | string \| null | yes | null when the field was empty |
| newValue | string \| null | yes | |
| changedAt | timestamp | yes | |
 
Rules: append-only, never edited or deleted. One entry per changed field. Written in the
same state update as the change itself, so a change can never exist without its entry.
Reassignment history comes from entries where `field = technicianId`.
 
## Import results (not persisted beyond the last import)
ImportedRow: `rowNumber`, the resulting `workOrder`, and `changes`: a list of
`{ field, from, to, reason }` for every value that was normalized.
 
RejectedRow: `rowNumber`, the `raw` row as read, and `reasons`: plain-English strings.
 
## Current user (optional dispatcher/technician views)
`{ role: Role, technicianId: string | null }`, chosen with a role switcher in the UI.
This is a view filter only, not security: there is no login and no server. A real
version needs the server-side checks.
 
## Persisted state (localStorage key `workorders.v1`)
`{ version: 1, workOrders, technicians, auditEntries, lastImport }`
 
## Open decisions: settle in plan mode and log in docs/ASSUMPTIONS.md
Resolved (details in docs/ASSUMPTIONS.md):
- Rows that break a business rule on import: loaded and flagged, not rejected.
- A missing priority: allowed as `null` when stored, required on the form.
- `completedOn` for orders imported as Completed: `null`; days open falls back to `dueOn`
  and is marked as an estimate.
- The initial import writes no audit entries.

Still open:
- How to handle each type of messy row: which values are normalized, which rows are rejected
  (settled in the CSV import slice).
 