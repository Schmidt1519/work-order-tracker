import { z } from 'zod'
import { isoTimestamp, requiredText } from './primitives'
import { WorkOrderSchema } from './workOrder'

const rowNumber = z.number().int().positive()

/** A value the import normalized, e.g. priority "medium" -> "Medium". */
export const ImportChangeSchema = z.object({
  field: requiredText('Field'),
  from: z.string().nullable(),
  to: z.string().nullable(),
  reason: requiredText('Reason'),
})

export const ImportedRowSchema = z.object({
  rowNumber,
  workOrder: WorkOrderSchema,
  changes: z.array(ImportChangeSchema),
})

export const RejectedRowSchema = z.object({
  rowNumber,
  /** The row as read from the file, before any cleaning. */
  raw: z.record(z.string(), z.unknown()),
  /** Plain-English reasons shown to the user. */
  reasons: z.array(requiredText('Reason')).min(1),
})

/** Kept only for the most recent import. */
export const ImportResultSchema = z.object({
  importedAt: isoTimestamp('Imported at'),
  imported: z.array(ImportedRowSchema),
  rejected: z.array(RejectedRowSchema),
})
