// Status values are defined once, here (see CLAUDE.md).
// Allowed transitions are added in the status-flow slice.

export const STATUSES = [
  'New',
  'Scheduled',
  'In Progress',
  'Completed',
  'Cancelled',
] as const

export type Status = (typeof STATUSES)[number]
