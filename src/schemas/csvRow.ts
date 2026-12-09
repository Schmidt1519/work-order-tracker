import { z } from 'zod'

/** Columns the work-order CSV must have. Order in the file doesn't matter; extra columns are ignored. */
export const CSV_COLUMNS = [
  'id',
  'customer',
  'town',
  'issue',
  'priority',
  'status',
  'assigned_to',
  'created',
  'due',
] as const

export type CsvColumn = (typeof CSV_COLUMNS)[number]

/**
 * A row as read from the file, after split lines are joined but before any cleaning.
 * Every column is present as a string (possibly empty). Cleaning happens in
 * src/lib/csvImport.ts; the cleaned row is then validated against WorkOrderSchema.
 */
export const CsvRowSchema = z.object(
  Object.fromEntries(CSV_COLUMNS.map((c) => [c, z.string()])) as Record<CsvColumn, z.ZodString>,
)

export type CsvRow = z.infer<typeof CsvRowSchema>
