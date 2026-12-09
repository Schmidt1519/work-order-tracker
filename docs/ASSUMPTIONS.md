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
- **Saved data that fails `PersistedStateSchema`** (wrong version, duplicate IDs, unknown technician)
  is treated as no saved data.

## Audit log
- **A work order holds only its current state.** History lives in audit entries.
- **The initial import writes no audit entries.** What the import normalized is shown in the
  import report instead.
- **Every update to an existing order writes one entry per changed field** (old value → new value).
  The change and its entries are **all or nothing, like a database transaction**: the new state is
  built and validated first, and if any part fails, nothing is saved.

## CSV import (to be built)
- **Technician names broken across two lines** (`T.` / `Nguyen,...` in the sample) are repaired after
  PapaParse by joining the fragment row back on. Each repair is recorded as a normalization.
- **Rows that break a business rule** (see above) are loaded and flagged, not rejected.
