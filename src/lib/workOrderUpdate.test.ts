import { describe, expect, it } from 'vitest'
import { sampleState } from './appState'
import { TECHNICIAN_REQUIRED_MESSAGE } from './status'
import type { PersistedState } from './types'
import { updateWorkOrder, type UpdateContext, type WorkOrderPatch } from './workOrderUpdate'

const IMPORTED_AT = '2026-12-09T16:41:00Z'
const CTX: UpdateContext = { actor: 'dispatcher', now: '2026-12-10T09:00:00Z', today: '2026-12-10' }

function update(state: PersistedState, id: string, patch: WorkOrderPatch, ctx = CTX) {
  return updateWorkOrder(state, id, patch, ctx)
}

function updateOk(state: PersistedState, id: string, patch: WorkOrderPatch, ctx = CTX) {
  const result = update(state, id, patch, ctx)
  if (!result.ok) throw new Error(`expected success: ${result.errors.join('; ')}`)
  return result.state
}

const order = (state: PersistedState, id: string) => {
  const found = state.workOrders.find((o) => o.id === id)
  if (!found) throw new Error(`${id} missing`)
  return found
}

describe('updateWorkOrder: status changes', () => {
  it('completes an order, setting completedOn and writing one audit entry per changed field', () => {
    const state = sampleState(IMPORTED_AT)
    const next = updateOk(state, 'WO-1001', { status: 'Completed' })

    expect(order(next, 'WO-1001')).toMatchObject({
      status: 'Completed',
      completedOn: '2026-12-10',
      lastModifiedDate: CTX.now,
    })
    expect(next.auditEntries).toEqual([
      {
        id: 'audit-1',
        workOrderId: 'WO-1001',
        actor: 'dispatcher',
        field: 'status',
        oldValue: 'In Progress',
        newValue: 'Completed',
        changedAt: CTX.now,
      },
      {
        id: 'audit-2',
        workOrderId: 'WO-1001',
        actor: 'dispatcher',
        field: 'completedOn',
        oldValue: null,
        newValue: '2026-12-10',
        changedAt: CTX.now,
      },
    ])
  })

  it('leaves other orders untouched and does not change the input state', () => {
    const state = sampleState(IMPORTED_AT)
    const snapshot = structuredClone(state)
    const next = updateOk(state, 'WO-1002', { status: 'Scheduled' })

    expect(state).toEqual(snapshot)
    expect(next.workOrders.filter((o) => o.id !== 'WO-1002')).toEqual(
      state.workOrders.filter((o) => o.id !== 'WO-1002'),
    )
  })

  it('blocks a skipped step and changes nothing', () => {
    const state = sampleState(IMPORTED_AT)
    expect(update(state, 'WO-1002', { status: 'Completed' })).toEqual({
      ok: false,
      errors: ['A New work order can only move to Scheduled or Cancelled, not Completed'],
    })
  })

  it('blocks Completed without a technician (WO-1002 moved to In Progress first)', () => {
    let state = sampleState(IMPORTED_AT)
    state = updateOk(state, 'WO-1002', { status: 'Scheduled' })
    state = updateOk(state, 'WO-1002', { status: 'In Progress' })

    expect(update(state, 'WO-1002', { status: 'Completed' })).toEqual({
      ok: false,
      errors: [TECHNICIAN_REQUIRED_MESSAGE],
    })
  })

  it('allows assigning a technician and completing in the same change', () => {
    let state = sampleState(IMPORTED_AT)
    state = updateOk(state, 'WO-1002', { status: 'Scheduled' })
    state = updateOk(state, 'WO-1002', { status: 'In Progress' })
    state = updateOk(state, 'WO-1002', { status: 'Completed', technicianId: 'tech-d-ortiz' })

    expect(order(state, 'WO-1002')).toMatchObject({ status: 'Completed', technicianId: 'tech-d-ortiz' })
    expect(state.auditEntries.map((e) => [e.id, e.field])).toEqual([
      ['audit-1', 'status'],
      ['audit-2', 'status'],
      ['audit-3', 'status'],
      ['audit-4', 'technicianId'],
      ['audit-5', 'completedOn'],
    ])
  })

  it('cancels a Completed order without touching completedOn', () => {
    const state = sampleState(IMPORTED_AT)
    const next = updateOk(state, 'WO-1004', { status: 'Cancelled' })
    expect(order(next, 'WO-1004')).toMatchObject({ status: 'Cancelled', completedOn: null })
    expect(next.auditEntries.map((e) => e.field)).toEqual(['status'])
  })

  it('refuses any change of status on a Cancelled order (WO-1009)', () => {
    const state = sampleState(IMPORTED_AT)
    expect(update(state, 'WO-1009', { status: 'New' })).toEqual({
      ok: false,
      errors: ['A Cancelled work order cannot change status'],
    })
  })
})

describe('updateWorkOrder: all or nothing', () => {
  it('returns the same state and writes nothing when nothing changed', () => {
    const state = sampleState(IMPORTED_AT)
    const result = update(state, 'WO-1001', { status: 'In Progress', customer: 'J. Alvarez' })
    expect(result).toEqual({ ok: true, state })
    if (result.ok) expect(result.state).toBe(state)
  })

  it('rejects an invalid value and writes no audit entry', () => {
    const state = sampleState(IMPORTED_AT)
    expect(update(state, 'WO-1001', { status: 'Completed', customer: '' })).toEqual({
      ok: false,
      errors: ['Customer is required'],
    })
  })

  it('rejects an unknown technician', () => {
    const state = sampleState(IMPORTED_AT)
    expect(update(state, 'WO-1002', { technicianId: 'tech-nobody' })).toEqual({
      ok: false,
      errors: ['The selected technician does not exist'],
    })
  })

  it('reports an unknown work order', () => {
    expect(update(sampleState(IMPORTED_AT), 'WO-9999', { status: 'Scheduled' })).toEqual({
      ok: false,
      errors: ['Work order WO-9999 was not found'],
    })
  })

  it('records the actor and time of each change', () => {
    const state = sampleState(IMPORTED_AT)
    const later = { actor: 'technician', now: '2026-12-11T14:30:00Z', today: '2026-12-11' }
    const next = updateOk(state, 'WO-1003', { status: 'In Progress' }, later)
    expect(next.auditEntries[0]).toMatchObject({ actor: 'technician', changedAt: later.now })
  })
})
