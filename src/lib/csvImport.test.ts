import { describe, expect, it } from 'vitest'
import sampleCsv from '../data/sample.csv?raw'
import { WorkOrderSchema, workOrderRuleIssues } from '../schemas/workOrder'
import { importWorkOrdersCsv, technicianIdFor, type CsvImportOutcome } from './csvImport'

const NOW = '2026-12-09T16:41:00Z'
const HEADER = 'id,customer,town,issue,priority,status,assigned_to,created,due'

function importOk(text: string) {
  const outcome: CsvImportOutcome = importWorkOrdersCsv(text, NOW)
  if (!outcome.ok) throw new Error(`expected import to succeed: ${outcome.error}`)
  return outcome
}

function csv(...rows: string[]) {
  return [HEADER, ...rows].join('\n')
}

const sample = importOk(sampleCsv)
const imported = (id: string) => {
  const row = sample.report.imported.find((r) => r.workOrder.id === id)
  if (!row) throw new Error(`${id} was not imported`)
  return row
}

describe('sample CSV from the brief', () => {
  it('reads 10 records: imports 9 and rejects 1', () => {
    expect(sample.workOrders.map((o) => o.id)).toEqual([
      'WO-1001', 'WO-1002', 'WO-1003', 'WO-1004', 'WO-1005',
      'WO-1006', 'WO-1008', 'WO-1009', 'WO-1010',
    ])
    expect(sample.report.rejected).toHaveLength(1)
  })

  it('produces orders that are valid stored data', () => {
    for (const order of sample.workOrders) {
      expect(WorkOrderSchema.safeParse(order).success).toBe(true)
      expect(order.lastModifiedDate).toBe(NOW)
      expect(order.completedOn).toBeNull()
    }
    expect(sample.report.importedAt).toBe(NOW)
  })

  it('reports the file line each record starts on', () => {
    expect(imported('WO-1001').rowNumber).toBe(2)
    expect(imported('WO-1002').rowNumber).toBe(4)
    expect(imported('WO-1010').rowNumber).toBe(16)
  })

  it('builds the technician list from the distinct names', () => {
    expect(sample.technicians).toEqual([
      { id: 'tech-t-nguyen', name: 'T. Nguyen', active: true },
      { id: 'tech-d-ortiz', name: 'D. Ortiz', active: true },
    ])
  })
})

describe('messy case: a name split across two lines', () => {
  it('joins it back and records the repair (WO-1001)', () => {
    const row = imported('WO-1001')
    expect(row.workOrder.technicianId).toBe('tech-t-nguyen')
    expect(row.workOrder.createdOn).toBe('2026-11-02')
    expect(row.changes).toContainEqual({
      field: 'assigned_to',
      from: 'T.\nNguyen',
      to: 'T. Nguyen',
      reason: 'Joined a value that was split across two lines',
    })
  })

  it('does not join a short row onto a following full row', () => {
    const outcome = importOk(csv('WO-1,A,B,C,High,New', 'WO-2,A,B,C,High,New,,2026-11-01,2026-11-02'))
    expect(outcome.workOrders.map((o) => o.id)).toEqual(['WO-2'])
    expect(outcome.report.rejected[0].reasons).toEqual([
      'Row has 6 values but the file has 9 columns.',
    ])
  })
})

describe('messy case: wrong capitalization', () => {
  it('fixes lowercase priority and status (WO-1002)', () => {
    const row = imported('WO-1002')
    expect(row.workOrder.priority).toBe('Medium')
    expect(row.workOrder.status).toBe('New')
    expect(row.changes).toEqual([
      { field: 'priority', from: 'medium', to: 'Medium', reason: 'Matched to the standard value' },
      { field: 'status', from: 'new', to: 'New', reason: 'Matched to the standard value' },
    ])
  })

  it('fixes "In progress" to "In Progress" (WO-1006)', () => {
    expect(imported('WO-1006').workOrder.status).toBe('In Progress')
  })
})

describe('messy case: MM/DD/YYYY date', () => {
  it('converts it to YYYY-MM-DD and records it (WO-1006)', () => {
    const row = imported('WO-1006')
    expect(row.workOrder.dueOn).toBe('2026-11-08')
    expect(row.changes).toContainEqual({
      field: 'due',
      from: '11/08/2026',
      to: '2026-11-08',
      reason: 'Converted from MM/DD/YYYY',
    })
  })
})

describe('messy case: blank priority', () => {
  it('imports with no priority and flags it (WO-1005)', () => {
    const order = imported('WO-1005').workOrder
    expect(order.priority).toBeNull()
    expect(workOrderRuleIssues(order)).toContainEqual({
      field: 'priority',
      message: 'Priority is required',
    })
  })
})

describe('messy case: duplicate ID', () => {
  it('keeps the first WO-1002 and rejects the second with a reason', () => {
    expect(sample.workOrders.filter((o) => o.id === 'WO-1002')).toHaveLength(1)
    expect(sample.report.rejected[0]).toMatchObject({
      rowNumber: 13,
      raw: { id: 'WO-1002', priority: 'Medium', status: 'New' },
      reasons: ['Duplicate ID WO-1002: already imported from line 4 with the same details.'],
    })
  })

  it('says so when the duplicate has different details', () => {
    const outcome = importOk(
      csv('WO-1,A,B,C,High,New,,2026-11-01,2026-11-02', 'WO-1,A,B,C,Low,New,,2026-11-01,2026-11-02'),
    )
    expect(outcome.report.rejected[0].reasons).toEqual([
      'Duplicate ID WO-1: already imported from line 2 with different details. The first one was kept.',
    ])
  })
})

describe('messy case: rows that break a business rule are loaded, not rejected', () => {
  it('imports Completed with no technician (WO-1008)', () => {
    const order = imported('WO-1008').workOrder
    expect(order.status).toBe('Completed')
    expect(order.technicianId).toBeNull()
  })

  it('imports and flags a due date before the created date (WO-1010)', () => {
    const order = imported('WO-1010').workOrder
    expect(workOrderRuleIssues(order)).toContainEqual({
      field: 'dueOn',
      message: 'Due date cannot be before the created date',
    })
  })
})

describe('messy case: values that cannot be fixed are rejected', () => {
  it('rejects an unknown status with the schema message', () => {
    const outcome = importOk(csv('WO-1,A,B,C,High,Done,,2026-11-01,2026-11-02'))
    expect(outcome.report.rejected[0].reasons).toEqual([
      'Status must be one of: New, Scheduled, In Progress, Completed, Cancelled',
    ])
  })

  it('rejects an unknown priority', () => {
    const outcome = importOk(csv('WO-1,A,B,C,Urgent,New,,2026-11-01,2026-11-02'))
    expect(outcome.report.rejected[0].reasons).toEqual([
      'Priority must be one of: Low, Medium, High',
    ])
  })

  it('rejects missing required text and unreadable dates, listing every reason', () => {
    const outcome = importOk(csv('WO-1,,B,C,High,New,,Nov 1,2026-02-30'))
    expect(outcome.report.rejected[0].reasons).toEqual([
      'Customer is required',
      'Created date must be a date in YYYY-MM-DD format',
      'Due date is not a real calendar date',
    ])
  })
})

describe('messy case: extra spaces', () => {
  it('trims and collapses spaces, recording each change', () => {
    const outcome = importOk(csv(' WO-1 ,Maple  Dental,B,C, high ,New,T.  Nguyen,2026-11-01,2026-11-02'))
    const row = outcome.report.imported[0]
    expect(row.workOrder).toMatchObject({
      id: 'WO-1',
      customer: 'Maple Dental',
      priority: 'High',
      technicianId: 'tech-t-nguyen',
    })
    expect(row.changes.map((c) => c.field)).toEqual(['id', 'customer', 'priority', 'assigned_to'])
  })
})

describe('file-level handling', () => {
  it('accepts columns in any order, any header case, and ignores extra columns', () => {
    const text = 'Due,ID,Customer,Town,Issue,Priority,Status,Assigned_To,Created,notes\n' +
      '2026-11-02,WO-1,A,B,C,High,New,,2026-11-01,call first'
    const outcome = importOk(text)
    expect(outcome.workOrders[0]).toMatchObject({ id: 'WO-1', dueOn: '2026-11-02' })
  })

  it('handles Windows line endings, a byte-order mark and blank lines', () => {
    const text = '﻿' + csv('', 'WO-1,A,B,C,High,New,T.', 'Nguyen,2026-11-01,2026-11-02').replace(/\n/g, '\r\n')
    const outcome = importOk(text)
    expect(outcome.report.imported[0]).toMatchObject({
      rowNumber: 3,
      workOrder: { technicianId: 'tech-t-nguyen' },
    })
  })

  it('fails with a message when required columns are missing', () => {
    expect(importWorkOrdersCsv('id,customer\nWO-1,A', NOW)).toEqual({
      ok: false,
      error: 'The file is missing required column(s): town, issue, priority, status, assigned_to, created, due.',
    })
  })

  it('fails with a message when the file is empty', () => {
    expect(importWorkOrdersCsv('', NOW)).toEqual({ ok: false, error: 'The file is empty.' })
  })
})

describe('technicianIdFor', () => {
  it('makes a stable ID from a name', () => {
    expect(technicianIdFor('T. Nguyen')).toBe('tech-t-nguyen')
    expect(technicianIdFor('D. Ortiz')).toBe('tech-d-ortiz')
  })
})
