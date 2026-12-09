import { describe, expect, it } from 'vitest'
import { PrioritySchema, RoleSchema, StatusSchema } from './enums'
import { isoDate, isoTimestamp, requiredText } from './primitives'

describe('isoDate', () => {
  const schema = isoDate('Due date')

  it('accepts a real YYYY-MM-DD date', () => {
    expect(schema.safeParse('2026-11-08').success).toBe(true)
  })

  it.each([
    ['11/08/2026', 'Due date must be a date in YYYY-MM-DD format'],
    ['', 'Due date is required'], // blank gets "required", not a format message
    ['2026-02-30', 'Due date is not a real calendar date'],
  ])('rejects %j with a plain-English message', (input, message) => {
    const result = schema.safeParse(input)
    expect(result.success).toBe(false)
    expect(result.error?.issues.map((i) => i.message)).toEqual([message])
  })
})

describe('isoTimestamp', () => {
  const schema = isoTimestamp('Changed at')

  it('accepts a UTC timestamp', () => {
    expect(schema.safeParse('2026-12-09T16:41:00Z').success).toBe(true)
  })

  it('rejects a bare date', () => {
    expect(schema.safeParse('2026-12-09').success).toBe(false)
  })
})

describe('requiredText', () => {
  const schema = requiredText('Customer')

  it('trims surrounding whitespace', () => {
    expect(schema.parse('  Maple Dental ')).toBe('Maple Dental')
  })

  it.each(['', '   '])('rejects blank value %j', (input) => {
    const result = schema.safeParse(input)
    expect(result.error?.issues[0].message).toBe('Customer is required')
  })
})

describe('enums use exact stored spelling', () => {
  it('accepts every documented value', () => {
    for (const s of ['New', 'Scheduled', 'In Progress', 'Completed', 'Cancelled']) {
      expect(StatusSchema.safeParse(s).success).toBe(true)
    }
    for (const p of ['Low', 'Medium', 'High']) {
      expect(PrioritySchema.safeParse(p).success).toBe(true)
    }
    for (const r of ['dispatcher', 'technician', 'admin']) {
      expect(RoleSchema.safeParse(r).success).toBe(true)
    }
  })

  // Messy CSV casing is normalized in the CSV layer; stored data must be exact.
  it.each(['new', 'In progress', ''])('Status rejects %j', (input) => {
    expect(StatusSchema.safeParse(input).success).toBe(false)
  })

  it('Priority says "required" when missing and lists values when wrong', () => {
    expect(PrioritySchema.safeParse(null).error?.issues[0].message).toBe('Priority is required')
    expect(PrioritySchema.safeParse('medium').error?.issues[0].message).toBe(
      'Priority must be one of: Low, Medium, High',
    )
  })
})
