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

export const TECHNICIAN_REQUIRED_MESSAGE =
  'A work order cannot be Completed unless a technician is assigned'

/**
 * "Completed needs a technician". Imported orders that already break it are flagged;
 * the status-flow slice will use the same check to block the move to Completed.
 */
export function technicianRequiredIssue(order: {
  status: Status
  technicianId: string | null
}): string | null {
  return order.status === 'Completed' && order.technicianId === null
    ? TECHNICIAN_REQUIRED_MESSAGE
    : null
}
