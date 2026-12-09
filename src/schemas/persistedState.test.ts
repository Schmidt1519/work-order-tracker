import { describe, expect, it } from 'vitest'
import type { PersistedState, WorkOrder } from '../lib/types'
import { AuditEntrySchema } from './auditEntry'
import { RejectedRowSchema } from './importResult'
import { PersistedStateSchema, STORAGE_KEY } from './persistedState'

const order: WorkOrder = {
  id: 'WO-1001',
  technicianId: 'tech-1',
  customer: 'J. Alvarez',
  town: 'Buhler',
  issue: 'Fiber cut at pedestal',
  priority: 'High',
  status: 'In Progress',
  createdOn: '2026-11-02',
  dueOn: '2026-11-04',
  completedOn: null,
  lastModifiedDate: '2026-12-09T16:41:00Z',
}

const state: PersistedState = {
  version: 1,
  workOrders: [order],
  technicians: [{ id: 'tech-1', name: 'T. Nguyen', active: true }],
  auditEntries: [],
  lastImport: null,
}

describe('PersistedStateSchema', () => {
  it('uses the documented localStorage key', () => {
    expect(STORAGE_KEY).toBe('workorders.v1')
  })

  it('accepts a valid state', () => {
    expect(PersistedStateSchema.safeParse(state).success).toBe(true)
  })

  it('rejects an unknown version', () => {
    expect(PersistedStateSchema.safeParse({ ...state, version: 2 }).success).toBe(false)
  })

  it('rejects duplicate work order IDs', () => {
    const result = PersistedStateSchema.safeParse({ ...state, workOrders: [order, order] })
    expect(result.error?.issues[0].message).toBe('Duplicate work order ID WO-1001')
  })

  it('rejects a work order assigned to an unknown technician', () => {
    const result = PersistedStateSchema.safeParse({ ...state, technicians: [] })
    expect(result.error?.issues[0].message).toBe(
      'Work order WO-1001 is assigned to an unknown technician',
    )
  })
})

describe('AuditEntrySchema', () => {
  it('accepts null old/new values (field was empty)', () => {
    const result = AuditEntrySchema.safeParse({
      id: 'a1',
      workOrderId: 'WO-1002',
      actor: 'dispatcher',
      field: 'technicianId',
      oldValue: null,
      newValue: 'tech-1',
      changedAt: '2026-12-09T16:41:00Z',
    })
    expect(result.success).toBe(true)
  })
})

describe('RejectedRowSchema', () => {
  it('requires at least one reason', () => {
    const result = RejectedRowSchema.safeParse({ rowNumber: 8, raw: { id: 'WO-1002' }, reasons: [] })
    expect(result.success).toBe(false)
  })
})
