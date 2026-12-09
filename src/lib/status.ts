// Status values and allowed transitions are defined once, here (see CLAUDE.md).
// The UI only offers the moves this module allows.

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
 * Forward one step at a time: New -> Scheduled -> In Progress -> Completed.
 * Cancelled is allowed from any status (brief: "Cancelled from any status"),
 * including Completed. Cancelled is final.
 */
const NEXT_STATUSES: Record<Status, readonly Status[]> = {
  New: ['Scheduled', 'Cancelled'],
  Scheduled: ['In Progress', 'Cancelled'],
  'In Progress': ['Completed', 'Cancelled'],
  Completed: ['Cancelled'],
  Cancelled: [],
}

/** Button text for moving an order into each status. */
export const STATUS_ACTION_LABELS: Record<Status, string> = {
  New: 'Move to New', // never offered: nothing moves back to New
  Scheduled: 'Schedule',
  'In Progress': 'Start work',
  Completed: 'Complete',
  Cancelled: 'Cancel',
}

export function allowedNextStatuses(from: Status): readonly Status[] {
  return NEXT_STATUSES[from]
}

export type TransitionCheck = { ok: true } | { ok: false; reason: string }

/**
 * Can an order currently in `from` end up as `next`? Staying in the same status is
 * always allowed. `next.technicianId` is the technician after the change, so assigning
 * a technician and completing in one edit works.
 */
export function checkTransition(
  from: Status,
  next: { status: Status; technicianId: string | null },
): TransitionCheck {
  if (next.status === from) return { ok: true }

  const allowed = NEXT_STATUSES[from]
  if (!allowed.includes(next.status)) {
    return {
      ok: false,
      reason:
        allowed.length === 0
          ? `A ${from} work order cannot change status`
          : `A ${from} work order can only move to ${allowed.join(' or ')}, not ${next.status}`,
    }
  }

  const technician = technicianRequiredIssue(next)
  return technician ? { ok: false, reason: technician } : { ok: true }
}

/**
 * "Completed needs a technician". Imported orders that already break it are flagged;
 * checkTransition uses it to block the move to Completed.
 */
export function technicianRequiredIssue(order: {
  status: Status
  technicianId: string | null
}): string | null {
  return order.status === 'Completed' && order.technicianId === null
    ? TECHNICIAN_REQUIRED_MESSAGE
    : null
}
