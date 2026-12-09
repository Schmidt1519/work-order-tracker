import { zodResolver } from '@hookform/resolvers/zod'
import { describe, expect, it } from 'vitest'
import type { WorkOrder, WorkOrderFormInput } from '../lib/types'
import { WorkOrderFormSchema, WorkOrderSchema, workOrderRuleIssues } from './workOrder'

const validOrder: WorkOrder = {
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

const validForm: WorkOrderFormInput = {
  customer: 'J. Alvarez',
  town: 'Buhler',
  issue: 'Fiber cut at pedestal',
  priority: 'High',
  technicianId: null,
  status: 'New',
  createdOn: '2026-11-02',
  dueOn: '2026-11-04',
}

function formErrors(input: unknown) {
  const result = WorkOrderFormSchema.safeParse(input)
  return result.success ? [] : result.error.issues.map((i) => [i.path.join('.'), i.message])
}

describe('WorkOrderSchema (stored shape, used by import)', () => {
  it('accepts a valid order', () => {
    expect(WorkOrderSchema.safeParse(validOrder).success).toBe(true)
  })

  it('accepts no technician and no priority (imported rows are loaded and flagged)', () => {
    const result = WorkOrderSchema.safeParse({ ...validOrder, technicianId: null, priority: null })
    expect(result.success).toBe(true)
  })

  it('accepts Completed with no technician (that rule lives in src/lib/status.ts)', () => {
    const result = WorkOrderSchema.safeParse({
      ...validOrder,
      status: 'Completed',
      technicianId: null,
    })
    expect(result.success).toBe(true)
  })

  it('rejects an empty string where null is meant', () => {
    expect(WorkOrderSchema.safeParse({ ...validOrder, technicianId: '' }).success).toBe(false)
    expect(WorkOrderSchema.safeParse({ ...validOrder, customer: '' }).success).toBe(false)
  })

  it('rejects a date-only lastModifiedDate (it is a timestamp)', () => {
    const result = WorkOrderSchema.safeParse({ ...validOrder, lastModifiedDate: '2026-12-09' })
    expect(result.success).toBe(false)
  })
})

describe('workOrderRuleIssues (flags on import, errors on the form)', () => {
  it('returns nothing for a clean order', () => {
    expect(workOrderRuleIssues(validOrder)).toEqual([])
  })

  it('flags a missing priority (sample row WO-1005)', () => {
    expect(workOrderRuleIssues({ ...validOrder, priority: null })).toEqual([
      { field: 'priority', message: 'Priority is required' },
    ])
  })

  it('flags a due date before the created date (sample row WO-1010)', () => {
    expect(
      workOrderRuleIssues({ ...validOrder, createdOn: '2026-11-12', dueOn: '2026-11-05' }),
    ).toEqual([{ field: 'dueOn', message: 'Due date cannot be before the created date' }])
  })

  it('allows due on the created date', () => {
    expect(
      workOrderRuleIssues({ ...validOrder, createdOn: '2026-11-05', dueOn: '2026-11-05' }),
    ).toEqual([])
  })
})

describe('WorkOrderFormSchema', () => {
  it('accepts a valid form', () => {
    expect(formErrors(validForm)).toEqual([])
  })

  it('requires priority', () => {
    expect(formErrors({ ...validForm, priority: null })).toContainEqual([
      'priority',
      'Priority is required',
    ])
  })

  it('blocks a due date before the created date', () => {
    expect(formErrors({ ...validForm, createdOn: '2026-11-12', dueOn: '2026-11-05' })).toEqual([
      ['dueOn', 'Due date cannot be before the created date'],
    ])
  })

  it('reports required text fields in plain English', () => {
    expect(formErrors({ ...validForm, customer: ' ', town: '', issue: '' })).toEqual([
      ['customer', 'Customer is required'],
      ['town', 'Town is required'],
      ['issue', 'Issue is required'],
    ])
  })

  it('reports the due-date rule together with other errors, so the user sees them all at once', () => {
    expect(formErrors({ ...validForm, customer: '', createdOn: '2026-11-12', dueOn: '2026-11-05' })).toEqual([
      ['customer', 'Customer is required'],
      ['dueOn', 'Due date cannot be before the created date'],
    ])
  })

  it('reports a missing priority once, not twice', () => {
    expect(formErrors({ ...validForm, priority: null })).toEqual([
      ['priority', 'Priority is required'],
    ])
  })

  it('works through the React Hook Form zodResolver', async () => {
    const resolver = zodResolver(WorkOrderFormSchema)
    const options = { fields: {}, shouldUseNativeValidation: false } as const

    const bad = await resolver({ ...validForm, dueOn: '2026-11-01' }, undefined, options)
    expect(bad.errors.dueOn?.message).toBe('Due date cannot be before the created date')

    const good = await resolver(validForm, undefined, options)
    expect(good.errors).toEqual({})
    expect(good.values).toEqual(validForm)
  })
})
