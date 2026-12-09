import { z } from 'zod'
import { isoTimestamp, requiredText } from './primitives'

/**
 * One changed field on an existing work order. Append-only: never edited or
 * deleted. Written in the same state update as the change (all or nothing).
 * The initial import writes no audit entries.
 */
export const AuditEntrySchema = z.object({
  id: requiredText('Audit entry ID'),
  workOrderId: requiredText('Work order ID'),
  actor: requiredText('Actor'),
  field: requiredText('Field'),
  oldValue: z.string().nullable(),
  newValue: z.string().nullable(),
  changedAt: isoTimestamp('Changed at'),
})
