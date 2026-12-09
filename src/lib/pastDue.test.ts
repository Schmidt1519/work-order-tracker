import { describe, expect, it } from 'vitest'
import { isPastDue, todayIso } from './pastDue'

const TODAY = '2026-12-09'

describe('isPastDue', () => {
  it('is true when due before today and still open', () => {
    expect(isPastDue({ dueOn: '2026-12-08', status: 'In Progress' }, TODAY)).toBe(true)
  })

  it('is false when due today or later', () => {
    expect(isPastDue({ dueOn: TODAY, status: 'New' }, TODAY)).toBe(false)
    expect(isPastDue({ dueOn: '2026-12-10', status: 'New' }, TODAY)).toBe(false)
  })

  it.each(['Completed', 'Cancelled'] as const)('is false for %s orders', (status) => {
    expect(isPastDue({ dueOn: '2026-01-01', status }, TODAY)).toBe(false)
  })
})

describe('todayIso', () => {
  it('formats a local date as YYYY-MM-DD', () => {
    expect(todayIso(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05')
  })
})
