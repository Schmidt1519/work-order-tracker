import { z } from 'zod'

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/** True when a YYYY-MM-DD string names a real calendar day (rejects 2026-02-30). */
function isRealCalendarDate(value: string): boolean {
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

/** A date without a time, stored as `YYYY-MM-DD` (no Date objects, so no timezone shifts). */
export const isoDate = (label: string) =>
  z
    .string({ error: `${label} is required` })
    .min(1, { error: `${label} is required`, abort: true })
    // abort: a value in the wrong format gets one message, not a second "not a real date" one.
    .regex(ISO_DATE, { error: `${label} must be a date in YYYY-MM-DD format`, abort: true })
    .refine(isRealCalendarDate, { error: `${label} is not a real calendar date` })

/** A point in time, stored as an ISO 8601 UTC string, e.g. `2026-12-09T16:41:00Z`. */
export const isoTimestamp = (label: string) =>
  z.iso.datetime({ error: `${label} must be an ISO 8601 UTC timestamp` })

/** Required text: trimmed, and an empty string is not allowed (missing data is `null`, never `""`). */
export const requiredText = (label: string) =>
  z.string({ error: `${label} is required` }).trim().min(1, { error: `${label} is required` })
