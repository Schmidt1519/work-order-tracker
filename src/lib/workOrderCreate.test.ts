import { describe, expect, it } from 'vitest'
import { sampleState } from './appState'
import type { WorkOrderFormValues } from './types'
import { createWorkOrder, nextWorkOrderId } from './workOrderCreate'

const IMPORTED_AT = '2026-12-09T16:41:00Z'
const NOW = '2026-12-10T09:00:00Z'

const values: WorkOrderFormValues = {
  customer: 'Prairie Vet Clinic',
  town: 'Newton',
  issue: 'No dial tone',
  priority: 'High',
  technicianId: null,
  status: 'New',
  createdOn: '2026-12-10',
  dueOn: '2026-12-12',
}

describe('nextWorkOrderId', () => {
  it('is one more than the highest WO number', () => {
    expect(nextWorkOrderId([{ id: 'WO-1001' }, { id: 'WO-1010' }, { id: 'WO-1003' }])).toBe(
      'WO-1011',
    )
  })

  it('ignores IDs in another format', () => {
    expect(nextWorkOrderId([{ id: 'WO-1005' }, { id: 'LEGACY-99999' }])).toBe('WO-1006')
  })

  it('starts at WO-1001 when there are no orders', () => {
    expect(nextWorkOrderId([])).toBe('WO-1001')
  })
})

describe('createWorkOrder', () => {
  it('adds a New order with the next ID and no audit entries', () => {
    const state = sampleState(IMPORTED_AT)
    const result = createWorkOrder(state, values, { now: NOW })
    if (!result.ok) throw new Error(result.errors.join('; '))

    expect(result.id).toBe('WO-1011')
    expect(result.state.workOrders).toHaveLength(10)
    expect(result.state.workOrders.at(-1)).toEqual({
      ...values,
      id: 'WO-1011',
      completedOn: null,
      lastModifiedDate: NOW,
    })
    expect(result.state.auditEntries).toEqual([])
  })

  it('keeps counting up for each new order', () => {
    const first = createWorkOrder(sampleState(IMPORTED_AT), values, { now: NOW })
    if (!first.ok) throw new Error('first create failed')
    const second = createWorkOrder(first.state, values, { now: NOW })
    expect(second.ok && second.id).toBe('WO-1012')
  })

  it('accepts an existing technician', () => {
    const result = createWorkOrder(
      sampleState(IMPORTED_AT),
      { ...values, technicianId: 'tech-d-ortiz' },
      { now: NOW },
    )
    expect(result.ok).toBe(true)
  })

  it('rejects invalid values with the schema messages, changing nothing', () => {
    const state = sampleState(IMPORTED_AT)
    const snapshot = structuredClone(state)
    const result = createWorkOrder(
      state,
      { ...values, customer: ' ', dueOn: '2026-12-01' },
      { now: NOW },
    )
    expect(result).toEqual({
      ok: false,
      errors: ['Customer is required', 'Due date cannot be before the created date'],
    })
    expect(state).toEqual(snapshot)
  })

  it('requires new orders to start as New', () => {
    const result = createWorkOrder(
      sampleState(IMPORTED_AT),
      { ...values, status: 'Completed', technicianId: 'tech-d-ortiz' },
      { now: NOW },
    )
    expect(result).toEqual({ ok: false, errors: ['A new work order must start as New'] })
  })

  it('rejects an unknown technician', () => {
    const result = createWorkOrder(
      sampleState(IMPORTED_AT),
      { ...values, technicianId: 'tech-nobody' },
      { now: NOW },
    )
    expect(result).toEqual({ ok: false, errors: ['The selected technician does not exist'] })
  })
})
