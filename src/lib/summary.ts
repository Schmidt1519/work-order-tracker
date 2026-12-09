import { isPastDue } from './pastDue'
import { STATUSES } from './status'
import type { Status, WorkOrder } from './types'

export type DaysOpen = {
  days: number
  /** True when there's no completion date and the due date was used instead. */
  estimated: boolean
}

export type WorkOrderSummary = {
  byStatus: Record<Status, number>
  pastDue: number
  /** Average days open for Completed orders, rounded to one decimal; null if there are none. */
  averageDaysOpen: number | null
  /** Completed orders included in the average. */
  completedCounted: number
  /** How many of those used the due date because no completion date was recorded. */
  estimatedCount: number
  /** Completed orders left out because their end date is before their created date. */
  excludedCount: number
}

const MS_PER_DAY = 24 * 60 * 60 * 1000

/** Whole days between two YYYY-MM-DD dates (UTC, so daylight saving can't shift it). */
function daysBetween(from: string, to: string): number {
  const utc = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number)
    return Date.UTC(y, m - 1, d)
  }
  return Math.round((utc(to) - utc(from)) / MS_PER_DAY)
}

/**
 * Days a Completed order was open: completedOn − createdOn. Orders imported as Completed
 * have no completedOn, so dueOn is used and the result is marked as an estimate
 * (same idea as SQL COALESCE(completed_on, due_on) − created_on). Null for other statuses.
 */
export function daysOpen(order: WorkOrder): DaysOpen | null {
  if (order.status !== 'Completed') return null
  const end = order.completedOn ?? order.dueOn
  return { days: daysBetween(order.createdOn, end), estimated: order.completedOn === null }
}

export function summarize(orders: WorkOrder[], today: string): WorkOrderSummary {
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<Status, number>
  let pastDue = 0
  let totalDays = 0
  let completedCounted = 0
  let estimatedCount = 0
  let excludedCount = 0

  for (const order of orders) {
    byStatus[order.status] += 1
    if (isPastDue(order, today)) pastDue += 1

    const open = daysOpen(order)
    if (open === null) continue
    if (open.days < 0) {
      // A bad date (end before created) would drag the average down, so it's left out and counted.
      excludedCount += 1
      continue
    }
    totalDays += open.days
    completedCounted += 1
    if (open.estimated) estimatedCount += 1
  }

  return {
    byStatus,
    pastDue,
    averageDaysOpen:
      completedCounted === 0 ? null : Math.round((totalDays / completedCounted) * 10) / 10,
    completedCounted,
    estimatedCount,
    excludedCount,
  }
}
