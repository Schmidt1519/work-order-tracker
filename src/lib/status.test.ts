import { describe, expect, it } from 'vitest'
import {
  STATUSES,
  TECHNICIAN_REQUIRED_MESSAGE,
  allowedNextStatuses,
  checkTransition,
  type Status,
} from './status'

const TECH = 'tech-t-nguyen'
const move = (from: Status, to: Status, technicianId: string | null = TECH) =>
  checkTransition(from, { status: to, technicianId })

describe('allowedNextStatuses', () => {
  it('moves forward one step at a time, with Cancel always available until Cancelled', () => {
    expect(allowedNextStatuses('New')).toEqual(['Scheduled', 'Cancelled'])
    expect(allowedNextStatuses('Scheduled')).toEqual(['In Progress', 'Cancelled'])
    expect(allowedNextStatuses('In Progress')).toEqual(['Completed', 'Cancelled'])
    expect(allowedNextStatuses('Completed')).toEqual(['Cancelled'])
    expect(allowedNextStatuses('Cancelled')).toEqual([])
  })
})

describe('checkTransition', () => {
  it.each(STATUSES)('allows staying in %s', (status) => {
    expect(move(status, status, null)).toEqual({ ok: true })
  })

  it('allows each forward step', () => {
    expect(move('New', 'Scheduled')).toEqual({ ok: true })
    expect(move('Scheduled', 'In Progress')).toEqual({ ok: true })
    expect(move('In Progress', 'Completed')).toEqual({ ok: true })
  })

  it.each(['New', 'Scheduled', 'In Progress', 'Completed'] as const)(
    'allows Cancelled from %s',
    (from) => {
      expect(move(from, 'Cancelled', null)).toEqual({ ok: true })
    },
  )

  it('blocks skipping a step, with a reason', () => {
    expect(move('New', 'Completed')).toEqual({
      ok: false,
      reason: 'A New work order can only move to Scheduled or Cancelled, not Completed',
    })
  })

  it('blocks moving backwards', () => {
    expect(move('In Progress', 'Scheduled').ok).toBe(false)
    expect(move('Completed', 'In Progress').ok).toBe(false)
  })

  it('treats Cancelled as final', () => {
    expect(move('Cancelled', 'New')).toEqual({
      ok: false,
      reason: 'A Cancelled work order cannot change status',
    })
  })

  it('blocks Completed without a technician', () => {
    expect(move('In Progress', 'Completed', null)).toEqual({
      ok: false,
      reason: TECHNICIAN_REQUIRED_MESSAGE,
    })
  })
})
