import type { WorkOrder } from './types'

/** Past due = due date is before today and the order is not Completed or Cancelled. */
export function isPastDue(order: Pick<WorkOrder, 'dueOn' | 'status'>, today: string): boolean {
  // YYYY-MM-DD strings sort the same way as the dates they name.
  return order.dueOn < today && order.status !== 'Completed' && order.status !== 'Cancelled'
}

/** Today's date in the user's local time zone, as YYYY-MM-DD. */
export function todayIso(date: Date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}
