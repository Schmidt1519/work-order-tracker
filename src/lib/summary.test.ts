import { describe, expect, it } from 'vitest'
import { sampleState } from './appState'
import { daysOpen, summarize } from './summary'
import type { WorkOrder } from './types'

const TODAY = '2026-12-09'
const { workOrders } = sampleState('2026-12-09T16:41:00Z')

const completed: WorkOrder = {
  ...workOrders[0],
  status: 'Completed',
  createdOn: '2026-11-01',
  dueOn: '2026-11-03',
  completedOn: '2026-11-11',
}

describe('daysOpen', () => {
  it('uses completedOn when recorded', () => {
    expect(daysOpen(completed)).toEqual({ days: 10, estimated: false })
  })

  it('falls back to the due date as an estimate when there is no completion date', () => {
    expect(daysOpen({ ...completed, completedOn: null })).toEqual({ days: 2, estimated: true })
  })

  it('is null for orders that are not Completed', () => {
    expect(daysOpen({ ...completed, status: 'Cancelled' })).toBeNull()
  })
})

describe('summarize', () => {
  it('summarizes the sample data', () => {
    expect(summarize(workOrders, TODAY)).toEqual({
      byStatus: { New: 1, Scheduled: 3, 'In Progress': 2, Completed: 2, Cancelled: 1 },
      pastDue: 6,
      // WO-1004 (10-28 to due 10-30) and WO-1008 (11-01 to due 11-03): 2 days each, estimated
      averageDaysOpen: 2,
      completedCounted: 2,
      estimatedCount: 2,
      excludedCount: 0,
    })
  })

  it('averages recorded and estimated days, rounded to one decimal', () => {
    const orders = [
      completed, // 10 days
      { ...completed, id: 'WO-2', completedOn: null }, // 2 days, estimated
      { ...completed, id: 'WO-3', completedOn: '2026-11-02' }, // 1 day
    ]
    expect(summarize(orders, TODAY)).toMatchObject({
      averageDaysOpen: 4.3,
      completedCounted: 3,
      estimatedCount: 1,
    })
  })

  it('leaves out a Completed order whose end date is before its created date', () => {
    const bad = { ...completed, id: 'WO-2', completedOn: null, dueOn: '2026-10-01' }
    expect(summarize([completed, bad], TODAY)).toMatchObject({
      averageDaysOpen: 10,
      completedCounted: 1,
      excludedCount: 1,
    })
  })

  it('has no average when nothing is Completed', () => {
    expect(summarize([], TODAY)).toMatchObject({
      byStatus: { New: 0, Scheduled: 0, 'In Progress': 0, Completed: 0, Cancelled: 0 },
      pastDue: 0,
      averageDaysOpen: null,
      completedCounted: 0,
    })
  })
})
