import { PersistedStateSchema } from '../schemas/persistedState'
import { checkTransition } from './status'
import type { AuditEntry, PersistedState, WorkOrder } from './types'

/** Fields a user can change on an existing order. */
export type WorkOrderPatch = Partial<
  Pick<
    WorkOrder,
    'customer' | 'town' | 'issue' | 'priority' | 'status' | 'technicianId' | 'createdOn' | 'dueOn'
  >
>

export type UpdateContext = {
  /** Who made the change, e.g. "dispatcher". */
  actor: string
  /** ISO UTC timestamp of the change. */
  now: string
  /** Local YYYY-MM-DD date, used for completedOn. */
  today: string
}

export type UpdateResult = { ok: true; state: PersistedState } | { ok: false; errors: string[] }

/**
 * Fields written to the audit log when they change. lastModifiedDate is left out:
 * it changes on every update, and the entries' changedAt already records when.
 */
const AUDITED_FIELDS = [
  'customer',
  'town',
  'issue',
  'priority',
  'status',
  'technicianId',
  'createdOn',
  'dueOn',
  'completedOn',
] as const satisfies readonly (keyof WorkOrder)[]

/**
 * The single way to change an existing work order. Works like a database transaction:
 * the new order and one audit entry per changed field are built and validated together,
 * and either both go into the returned state or nothing changes.
 *
 * Status moves are checked with src/lib/status.ts (including "Completed needs a technician").
 * Moving to Completed sets completedOn to today. A patch that changes nothing returns the
 * same state with no audit entries.
 */
export function updateWorkOrder(
  state: PersistedState,
  id: string,
  patch: WorkOrderPatch,
  ctx: UpdateContext,
): UpdateResult {
  const before = state.workOrders.find((o) => o.id === id)
  if (!before) return { ok: false, errors: [`Work order ${id} was not found`] }

  const after: WorkOrder = { ...before, ...patch }
  const errors: string[] = []

  const transition = checkTransition(before.status, after)
  if (!transition.ok) errors.push(transition.reason)

  if (after.status === 'Completed' && before.status !== 'Completed') {
    after.completedOn = ctx.today
  }

  if (after.technicianId !== null && !state.technicians.some((t) => t.id === after.technicianId)) {
    errors.push('The selected technician does not exist')
  }

  if (errors.length > 0) return { ok: false, errors }

  const changed = AUDITED_FIELDS.filter((field) => before[field] !== after[field])
  if (changed.length === 0) return { ok: true, state }

  after.lastModifiedDate = ctx.now

  // Append-only log, so the next number is always unused.
  const entries: AuditEntry[] = changed.map((field, i) => ({
    id: `audit-${state.auditEntries.length + i + 1}`,
    workOrderId: id,
    actor: ctx.actor,
    field,
    oldValue: before[field],
    newValue: after[field],
    changedAt: ctx.now,
  }))

  const next: PersistedState = {
    ...state,
    workOrders: state.workOrders.map((o) => (o.id === id ? after : o)),
    auditEntries: [...state.auditEntries, ...entries],
  }

  // Validate the whole result before committing it: if anything is invalid, nothing changes.
  const parsed = PersistedStateSchema.safeParse(next)
  if (!parsed.success) {
    return { ok: false, errors: [...new Set(parsed.error.issues.map((i) => i.message))] }
  }

  return { ok: true, state: parsed.data }
}
