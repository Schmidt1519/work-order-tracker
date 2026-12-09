import type { Priority, Status, Technician, WorkOrder } from './types'

/** Filter value for orders that have no priority (imported blank, e.g. sample WO-1005). */
export const NO_PRIORITY = 'none'

export type SortDirection = 'asc' | 'desc'

export type WorkOrderFilters = {
  /** Free text, matched against ID, customer, town, issue and technician name. */
  search: string
  /** '' means any. */
  status: Status | ''
  /** '' means any. */
  town: string
  /** '' means any. */
  priority: Priority | typeof NO_PRIORITY | ''
  sortDue: SortDirection
}

export const EMPTY_FILTERS: WorkOrderFilters = {
  search: '',
  status: '',
  town: '',
  priority: '',
  sortDue: 'asc',
}

/**
 * The orders to show for the given filters, sorted by due date (ties by ID).
 * The CSV export uses this too, so it always matches what's on screen.
 */
export function applyFilters(
  orders: WorkOrder[],
  filters: WorkOrderFilters,
  technicians: Technician[],
): WorkOrder[] {
  const names = new Map(technicians.map((t) => [t.id, t.name]))
  // Every word must appear somewhere, so "nguyen buhler" finds T. Nguyen's orders in Buhler.
  const terms = filters.search.trim().toLowerCase().split(/\s+/).filter(Boolean)

  const matchesSearch = (order: WorkOrder) => {
    if (terms.length === 0) return true
    const technician = order.technicianId ? (names.get(order.technicianId) ?? '') : ''
    const text = [order.id, order.customer, order.town, order.issue, technician]
      .join(' ')
      .toLowerCase()
    return terms.every((term) => text.includes(term))
  }

  const matchesPriority = (order: WorkOrder) => {
    if (filters.priority === '') return true
    if (filters.priority === NO_PRIORITY) return order.priority === null
    return order.priority === filters.priority
  }

  const direction = filters.sortDue === 'asc' ? 1 : -1

  return orders
    .filter(
      (order) =>
        matchesSearch(order) &&
        (filters.status === '' || order.status === filters.status) &&
        (filters.town === '' || order.town === filters.town) &&
        matchesPriority(order),
    )
    .sort((a, b) => {
      if (a.dueOn !== b.dueOn) return a.dueOn < b.dueOn ? -direction : direction
      return a.id.localeCompare(b.id)
    })
}

/** Distinct towns in the data, sorted, for the town filter. */
export function townOptions(orders: WorkOrder[]): string[] {
  return [...new Set(orders.map((o) => o.town))].sort((a, b) => a.localeCompare(b))
}

/** True when any filter (not the sort) narrows the list. */
export function hasActiveFilters(filters: WorkOrderFilters): boolean {
  return (
    filters.search.trim() !== '' ||
    filters.status !== '' ||
    filters.town !== '' ||
    filters.priority !== ''
  )
}
