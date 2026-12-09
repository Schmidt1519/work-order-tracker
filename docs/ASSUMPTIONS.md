# Assumptions and Decisions

Choices made where docs/BRIEF.md or docs/DATA_MODELS.md left room. Newest at the bottom of each section.

## Data model
- **Schema location.** Zod schemas live in `src/schemas/` (CLAUDE.md). `src/lib/types.ts` only
  derives TypeScript types from them, so each model is defined once. Status values are defined in
  `src/lib/status.ts` and the schema imports them.
- **One shared schema for import and form.** `WorkOrderSchema` holds the field rules (required text,
  exact enum spelling, real calendar dates) for both. Two cross-field rules live in
  `workOrderRuleIssues()`: imported rows that break them are **loaded and flagged**, and the form
  **blocks** them. Both use the same function and messages, so the rules can't drift apart:
  - missing priority (sample WO-1005) → `priority` is nullable when stored, required on the form
  - due date before created date (sample WO-1010)
- **"Completed needs a technician"** lives in `src/lib/status.ts`, not the schema, because it depends
  on the order's current status. Sample WO-1008 (Completed, no technician) is loaded and flagged.
- **`lastModifiedDate` is a UTC timestamp**, not a date. It's set to the time of every action,
  including the import. The name is kept from DATA_MODELS.md.
- **`completedOn` for orders imported as Completed** is stored as `null`, because the CSV has no
  completion date and we don't invent one. Average days open uses
  `(completedOn ?? dueOn) − createdOn` and marks the fallback as an estimate
  (same idea as SQL `COALESCE(completed_on, due_on) - created_on`).
- **Missing values are `null`, never `""`.** Required text is trimmed, and a blank value is rejected.
- **Saved data that fails `PersistedStateSchema`** (bad JSON, wrong version, duplicate IDs, unknown
  technician) is not used. The sample is loaded instead, and a notice tells the user.

## Status flow (`src/lib/status.ts`, `src/lib/workOrderUpdate.ts`)
- **Forward one step at a time:** New → Scheduled → In Progress → Completed. No skipping steps and
  no going back.
- **Cancelled is allowed from any status, including Completed**, because the brief and CLAUDE.md say
  "from any status". Cancelled is final. Cancelling asks for confirmation.
- **Completed needs a technician.** "Complete" is disabled with the reason shown. Assigning a
  technician and completing in the same edit is allowed.
- **Moving to Completed sets `completedOn` to today** (local date). Cancelling a Completed order
  leaves `completedOn` as it was.
- **Every change to an existing order goes through `updateWorkOrder`.** It builds the new order and
  its audit entries, validates the whole result, and returns both or nothing.
- **`lastModifiedDate` is not written to the audit log**, because it changes on every update and
  `changedAt` already records when. `completedOn` is logged.
- **Status changes don't require fixing data issues first.** For example, WO-1005 can be scheduled
  without a priority; the flag stays until the order is edited. The edit form enforces those rules.
- **The actor is `dispatcher`** until the optional role switcher exists.
- **Audit entry IDs are `audit-1`, `audit-2`, …** in order. The log is append-only, so a number is
  never reused.

## Edit form and change history
- **One form component for edit (now) and create (next slice).** React Hook Form with
  `zodResolver(WorkOrderFormSchema)`, so the form uses the same schema and messages as the import.
- **Saving an edit goes through `updateWorkOrder`**, the same as the status buttons. Only changed
  fields are logged, and a blocked status move shows as an error on the form.
- **Flagged imported orders must be fixed before an edit can be saved.** For example, WO-1005 needs a
  priority and WO-1010 needs a due date on or after its created date.
- **The status dropdown offers only the current status plus the allowed moves.**
- **The created date can't be changed when editing.** It's only set when an order is created.
- **"Unassigned" and an unchosen priority are stored as `null`**, never `""`.
- **The change history appears under the edit form**, newest first, showing technician names
  rather than IDs and "(empty)" for missing values. Values cleaned up on import are in the import
  report, not the history, because the import writes no audit entries.
- **If the order changes while the form is open** (for example, from a status button), the form
  reloads the latest values.

## Creating a work order
- **"New work order" opens the same form as editing**, checked against the same schema.
- **New orders start as New.** The status dropdown offers only New, and `createWorkOrder` refuses
  anything else.
- **The ID is one more than the highest `WO-<number>` in use** (WO-1011 after the sample). IDs in
  another format are ignored.
- **The created date defaults to today** and can be changed when creating, but not afterwards.
- **Creating an order writes no audit entries.** The log records changes to existing orders, as agreed.
- **Only one form is open at a time.** Opening "New work order" closes an open edit form, and the
  other way round.
- **A blank date says "… is required"** rather than a format message.
- **The form shows the "due before created" error together with any other errors**, instead of
  waiting until every other field is valid.

## Summary (`src/lib/summary.ts`)
- **The summary covers all work orders**, not just the filtered list.
- **Days open = `completedOn − createdOn`** for Completed orders. Orders imported as Completed have
  no completion date, so the due date is used and the summary says how many are estimates.
- **A Completed order whose end date is before its created date is left out of the average**, and
  the summary says so.
- **The average is rounded to one decimal**, and shows "—" when nothing is Completed.

## List view
- **"Today" for past-due checks** is the user's local date, not UTC.
- **Data-issue flags are worked out from the order each time**, never stored, so fixing the order
  clears the flag.
- **"Reset to sample data"** asks for confirmation first, because it replaces all work orders and
  the audit log.

## Search, filter and sort
- **The list is sorted by due date, earliest first, by default**, so the most overdue orders are at
  the top. Ties are broken by ID.
- **Search ignores case and matches every word** against ID, customer, town, issue and technician
  name.
- **The priority filter has a "No priority" option** for imported orders with a blank priority.
- **Town options come from the data**, not a fixed list.
- **Filters aren't saved.** They reset when the page reloads.
- **The CSV export will use the same `applyFilters`**, so it matches what's on screen.

## Audit log
- **A work order holds only its current state.** History lives in audit entries.
- **The initial import writes no audit entries.** What the import normalized is shown in the
  import report instead.
- **Every update to an existing order writes one entry per changed field** (old value → new value).
  The change and its entries are **all or nothing, like a database transaction**: the new state is
  built and validated first, and if any part fails, nothing is saved.

## CSV import (`src/lib/csvImport.ts`)
Every data row is either imported, with each cleaned-up value listed, or rejected with
plain-English reasons. Nothing is dropped or changed silently.

Cleaned up and recorded:
- **Values split across two lines** (`T.` / `Nguyen,...` in the sample). After PapaParse, a short
  row is joined with the next row when that one is short too and together they make up at most one
  full row. A short row followed by a full row is rejected instead.
- **Capitalization and spelling of status and priority**, ignoring case, spaces, hyphens and
  underscores (`medium` → `Medium`, `In progress` → `In Progress`).
- **`MM/DD/YYYY` dates** → `YYYY-MM-DD`. US month-first order is assumed because the team is in
  Kansas and the sample's `11/08/2026` only makes sense that way.
- **Extra spaces** around or inside values.

Loaded and flagged (not rejected): blank priority, due date before created date, and Completed
with no technician.

Rejected:
- **Duplicate ID.** The first row with that ID is kept. The reason says which line it came from and
  whether the duplicate's details match.
- **Values that can't be fixed:** an unknown status or priority, missing required text, or a date
  in another format. The reasons are the schema's messages.
- **Rows with the wrong number of values**, or rows PapaParse couldn't read.

Other choices:
- **Row number = the file line the record starts on** (header is line 1), so users can find it.
- **Header names** are matched ignoring case. Column order doesn't matter, and extra columns are ignored.
  A file missing a required column fails as a whole with a message.
- **Technicians** come from the distinct `assigned_to` names, with stable IDs (`T. Nguyen` → `tech-t-nguyen`).
