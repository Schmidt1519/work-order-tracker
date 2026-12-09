// Types only. The Zod schemas in src/schemas/ are the source of truth.
import type { z } from 'zod'
import type { AuditEntrySchema } from '../schemas/auditEntry'
import type { CurrentUserSchema } from '../schemas/currentUser'
import type { PrioritySchema, RoleSchema } from '../schemas/enums'
import type {
  ImportChangeSchema,
  ImportedRowSchema,
  ImportResultSchema,
  RejectedRowSchema,
} from '../schemas/importResult'
import type { PersistedStateSchema } from '../schemas/persistedState'
import type { TechnicianSchema } from '../schemas/technician'
import type { WorkOrderFormSchema, WorkOrderSchema } from '../schemas/workOrder'

export type { Status } from './status'
export type Priority = z.infer<typeof PrioritySchema>
export type Role = z.infer<typeof RoleSchema>

export type WorkOrder = z.infer<typeof WorkOrderSchema>
export type WorkOrderFormInput = z.input<typeof WorkOrderFormSchema>
export type WorkOrderFormValues = z.output<typeof WorkOrderFormSchema>
export type Technician = z.infer<typeof TechnicianSchema>
export type AuditEntry = z.infer<typeof AuditEntrySchema>

export type ImportChange = z.infer<typeof ImportChangeSchema>
export type ImportedRow = z.infer<typeof ImportedRowSchema>
export type RejectedRow = z.infer<typeof RejectedRowSchema>
export type ImportResult = z.infer<typeof ImportResultSchema>

export type CurrentUser = z.infer<typeof CurrentUserSchema>
export type PersistedState = z.infer<typeof PersistedStateSchema>
