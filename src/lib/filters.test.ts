import { describe, expect, it } from 'vitest'
import { sampleState } from './appState'
import {
  EMPTY_FILTERS,
  NO_PRIORITY,
  applyFilters,
  hasActiveFilters,
  townOptions,
  type WorkOrderFilters,
} from './filters'
import type { WorkOrder } from './types'

const { workOrders, technicians } = sampleState('2026-12-09T16:41:00Z')

const ids = (filters: Partial<WorkOrderFilters>, orders: WorkOrder[] = workOrders) =>
  applyFilters(orders, { ...EMPTY_FILTERS, ...filters }, technicians).map((o) => o.id)

// Sample due dates: 1004 10-30, 1008 11-03, 1001 11-04, 1010 11-05, 1006 11-08,
// 1005 11-09, 1002 11-10, 1003 11-12, 1009 11-20.
const BY_DUE_ASC = [
  'WO-1004', 'WO-1008', 'WO-1001', 'WO-1010', 'WO-1006',
  'WO-1005', 'WO-1002', 'WO-1003', 'WO-1009',
]

describe('applyFilters: sorting by due date', () => {
  it('shows everything, earliest due first, with no filters', () => {
    expect(ids({})).toEqual(BY_DUE_ASC)
  })

  it('sorts latest first', () => {
    expect(ids({ sortDue: 'desc' })).toEqual([...BY_DUE_ASC].reverse())
  })

  it('breaks ties by ID in both directions', () => {
    const tied = [workOrders[1], workOrders[0]].map((o) => ({ ...o, dueOn: '2026-11-01' }))
    expect(ids({ sortDue: 'asc' }, tied)).toEqual(['WO-1001', 'WO-1002'])
    expect(ids({ sortDue: 'desc' }, tied)).toEqual(['WO-1001', 'WO-1002'])
  })

  it('does not reorder the original array', () => {
    const before = workOrders.map((o) => o.id)
    ids({ sortDue: 'desc' })
    expect(workOrders.map((o) => o.id)).toEqual(before)
  })
})

describe('applyFilters: search', () => {
  it('matches customer, ignoring case', () => {
    expect(ids({ search: 'MAPLE' })).toEqual(['WO-1002'])
  })

  it('matches ID, town and issue', () => {
    expect(ids({ search: 'wo-1009' })).toEqual(['WO-1009'])
    expect(ids({ search: 'mcpherson' })).toEqual(['WO-1008'])
    expect(ids({ search: 'router' })).toEqual(['WO-1005'])
  })

  it('matches technician name', () => {
    expect(ids({ search: 'nguyen' })).toEqual(['WO-1001', 'WO-1006', 'WO-1003'])
  })

  it('requires every word to match', () => {
    expect(ids({ search: '  nguyen   buhler ' })).toEqual(['WO-1001', 'WO-1006'])
  })

  it('ignores a blank search', () => {
    expect(ids({ search: '   ' })).toEqual(BY_DUE_ASC)
  })
})

describe('applyFilters: status, town and priority', () => {
  it('filters by status', () => {
    expect(ids({ status: 'Scheduled' })).toEqual(['WO-1010', 'WO-1005', 'WO-1003'])
  })

  it('filters by town', () => {
    expect(ids({ town: 'Hutchinson' })).toEqual(['WO-1005', 'WO-1002'])
  })

  it('filters by priority', () => {
    expect(ids({ priority: 'High' })).toEqual(['WO-1004', 'WO-1008', 'WO-1001'])
  })

  it('finds orders with no priority', () => {
    expect(ids({ priority: NO_PRIORITY })).toEqual(['WO-1005'])
  })

  it('combines filters and search', () => {
    expect(ids({ town: 'Newton', status: 'Scheduled' })).toEqual(['WO-1003'])
    expect(ids({ town: 'Newton', status: 'Completed' })).toEqual([])
    expect(ids({ search: 'ortiz', priority: 'Medium' })).toEqual(['WO-1010'])
  })
})

describe('townOptions', () => {
  it('lists distinct towns, sorted', () => {
    expect(townOptions(workOrders)).toEqual(['Buhler', 'Hutchinson', 'Inman', 'McPherson', 'Newton'])
  })
})

describe('hasActiveFilters', () => {
  it('is false for no filters, even with a different sort', () => {
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false)
    expect(hasActiveFilters({ ...EMPTY_FILTERS, sortDue: 'desc', search: '  ' })).toBe(false)
  })

  it('is true when anything narrows the list', () => {
    expect(hasActiveFilters({ ...EMPTY_FILTERS, town: 'Inman' })).toBe(true)
    expect(hasActiveFilters({ ...EMPTY_FILTERS, priority: NO_PRIORITY })).toBe(true)
  })
})
