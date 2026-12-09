
# Work Order Tracker
 
Internal tool replacing a paid SaaS work-order tracker for a field operations team.
Full requirements: @docs/BRIEF.md
 
## Stack
- Vite + React + TypeScript (strict). No backend, no database.
- Data persists in localStorage under the key `workorders.v1`. Include a "Reset to sample data" action.
- Vitest for tests. Ask me before adding any other dependency (Papa Parse is pre-approved).
 
## Commands
- `npm run dev` / `npm test` / `npm run lint` / `npx tsc -b` (type check)
- Hooks lint after every edit and block `git commit` until lint, type check and tests pass.
 
## Architecture
- Business logic lives in pure, tested functions in `src/lib/`: CSV parsing and cleaning,
  validation, status transitions, past-due, summary stats, CSV export.
- Components in `src/components/` stay thin: they call `src/lib/` and render.
- The status-transition check (including "Completed needs a technician") lives in `src/lib/status.ts`,
  because it depends on the order's current status, not just the submitted values.
- Status values and allowed transitions are defined once, in `src/lib/status.ts`.
  The UI only offers the moves that module allows.
 
## Domain rules (from the brief)
- Status flow: New -> Scheduled -> In Progress -> Completed. Cancelled is allowed from any status.
- A work order cannot be Completed unless a technician is assigned.
- Past due = due date is before today and status is not Completed or Cancelled.
- Every edit and status change writes an audit entry: field, old value, new value, timestamp.
 
## Data handling
- The sample CSV is intentionally messy. Never silently drop or alter a row.
- CSV Parsing: Use PapaParse for all CSV parsing; do not write custom regex/split parsers. 
  Validate parsed rows against a Zod schema.
- Each row is either imported (with any normalization recorded) or rejected with a reason.
  Show both in the UI.
- Add a unit test for each messy-data case you handle.

## Forms & Validation
- React Hook Form with `@hookform/resolvers/zod` and Zod. Define all schemas in `src/schemas/`.
- The form (via zodResolver) and the CSV import both validate against it, so the rules never drift apart.
- Rejection reasons shown to the user come from its error messages, so write them in plain English.
 
## How to work with me
- Work in small slices. For anything beyond a small change, propose a plan and wait for my OK.
- When the brief is unclear, choose a reasonable option, tell me, and add it to `docs/ASSUMPTIONS.md`.
- Commit after each working slice with a clear message.
- Never disable lint rules, use `any`, or edit a test just to make it pass.
  If a test looks wrong, explain why and let me decide.
- Keep the UI plain. Working beats pretty.
 