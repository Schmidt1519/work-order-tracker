# Work Order Tracker

An internal web app for a field operations team to track fiber repair and install work orders.

## Why it matters

The team tracks its work in a paid third-party tool whose contract is ending. This app replaces it.
The data it starts from is messy: names split across lines, inconsistent capitalization, mixed date
formats, duplicate IDs and rows that break business rules. The app loads that data without silently
dropping or changing anything. Every row is either imported, with each cleanup listed, or rejected
with a plain-English reason.

## What it does

- **Loads work orders from CSV** and shows them in a list. An import report shows rejected rows and
  every value that was cleaned up.
- **Flags problems.** Past-due orders are flagged, and so are orders that break a rule: no priority,
  due date before created date, or Completed with no technician.
- **Search, filter and sort.** Search by ID, customer, town, issue or technician, filter by status,
  town and priority, and sort by due date.
- **Create and edit work orders** in a form with validation.
- **Enforces the status flow:** New → Scheduled → In Progress → Completed, one step at a time.
  Cancelled is allowed from any status, and an order can't be Completed without a technician.
- **Keeps an audit log.** Every edit and status change records the field, old value, new value, who
  and when. Each order's history is shown under its edit form.

Coming next: a summary (count by status, count past due, average days open for Completed orders) and
CSV export of the filtered list.

## How to use it

Requires Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev      # start the app, then open the URL it prints (usually http://localhost:5173)
```

In the app:

- **First run** imports the sample CSV (`src/data/sample.csv`). After that, changes are saved in the
  browser's localStorage (key `workorders.v1`).
- **New work order** opens a blank form. New orders start as New and get the next ID (WO-1011, …).
- **Edit** on a row opens the form and that order's change history.
- **Status buttons** on each row show only the allowed moves. Cancel asks for confirmation.
- **Reset to sample data** replaces everything, including the audit log, with the sample.

Other commands:

```sh
npm test         # run the tests (Vitest)
npm run lint     # lint (oxlint)
npx tsc -b       # type check
npm run build    # production build
```

There's no backend and no login. Data lives in the browser, so clearing site data resets the app.

## Built with

Vite, React and TypeScript (strict), Zod for validation, React Hook Form for forms, PapaParse for
CSV parsing, and Vitest with Testing Library for tests.

The project's code layout is described in `CLAUDE.md`. Decisions about messy data and the business
rules are recorded in [`docs/ASSUMPTIONS.md`](docs/ASSUMPTIONS.md).
