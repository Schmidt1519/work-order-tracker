import { describe, expect, it } from 'vitest'
import { dataIssues } from './dataIssues'
import { TECHNICIAN_REQUIRED_MESSAGE } from './status'
import type { WorkOrder } from './types'

const order: WorkOrder = {
  id: 'WO-1',
  technicianId: 'tech-t-nguyen',
  customer: 'A',
  town: 'B',
  issue: 'C',
  priority: 'High',
  status: 'Completed',
  createdOn: '2026-11-01',
  dueOn: '2026-11-03',
  completedOn: null,
  lastModifiedDate: '2026-12-09T16:41:00Z',
}

describe('dataIssues', () => {
  it('returns nothing for a clean order', () => {
    expect(dataIssues(order)).toEqual([])
  })

  it('flags Completed with no technician (sample WO-1008)', () => {
    expect(dataIssues({ ...order, technicianId: null })).toEqual([
      { field: 'technicianId', message: TECHNICIAN_REQUIRED_MESSAGE },
    ])
  })

  it('does not flag an open order with no technician', () => {
    expect(dataIssues({ ...order, status: 'New', technicianId: null })).toEqual([])
  })

  it('combines every rule the order breaks', () => {
    const issues = dataIssues({
      ...order,
      priority: null,
      technicianId: null,
      createdOn: '2026-11-12',
      dueOn: '2026-11-05',
    })
    expect(issues.map((i) => i.field)).toEqual(['priority', 'dueOn', 'technicianId'])
  })
})
