import { PersistedStateSchema } from '../schemas/persistedState'
import { WorkOrderFormSchema } from '../schemas/workOrder'
import type { PersistedState, WorkOrder, WorkOrderFormValues } from './types'

export type CreateResult =
  | { ok: true; state: PersistedState; id: string }
  | { ok: false; errors: string[] }

const ID_PATTERN = /^WO-(\d+)$/

/**
 * The next ID in the source format: one more than the highest `WO-<number>` in use
 * (WO-1011 after the sample). IDs in another format are ignored. Starts at WO-1001.
 */
export function nextWorkOrderId(orders: Pick<WorkOrder, 'id'>[]): string {
  const highest = orders.reduce((max, order) => {
    const match = ID_PATTERN.exec(order.id)
    return match ? Math.max(max, Number(match[1])) : max
  }, 1000)
  return `WO-${highest + 1}`
}

/**
 * Add a new work order. Like updateWorkOrder, it's all or nothing: the values are checked
 * with the shared form schema, the whole result with PersistedStateSchema, and the order
 * is added only if everything passes. New orders start as New, and creating an order
 * writes no audit entries (the log records changes to existing orders).
 */
export function createWorkOrder(
  state: PersistedState,
  values: WorkOrderFormValues,
  ctx: { now: string },
): CreateResult {
  const form = WorkOrderFormSchema.safeParse(values)
  if (!form.success) {
    return { ok: false, errors: [...new Set(form.error.issues.map((i) => i.message))] }
  }

  const errors: string[] = []
  if (form.data.status !== 'New') {
    errors.push('A new work order must start as New')
  }
  const { technicianId } = form.data
  if (technicianId !== null && !state.technicians.some((t) => t.id === technicianId)) {
    errors.push('The selected technician does not exist')
  }
  if (errors.length > 0) return { ok: false, errors }

  const order: WorkOrder = {
    ...form.data,
    id: nextWorkOrderId(state.workOrders),
    completedOn: null,
    lastModifiedDate: ctx.now,
  }

  const parsed = PersistedStateSchema.safeParse({
    ...state,
    workOrders: [...state.workOrders, order],
  })
  if (!parsed.success) {
    return { ok: false, errors: [...new Set(parsed.error.issues.map((i) => i.message))] }
  }

  return { ok: true, state: parsed.data, id: order.id }
}
