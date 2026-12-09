import { z } from 'zod'
import { AuditEntrySchema } from './auditEntry'
import { ImportResultSchema } from './importResult'
import { TechnicianSchema } from './technician'
import { WorkOrderSchema } from './workOrder'

export const STORAGE_KEY = 'workorders.v1'

/** Everything saved to localStorage. Anything that fails this is treated as no saved data. */
export const PersistedStateSchema = z
  .object({
    version: z.literal(1),
    workOrders: z.array(WorkOrderSchema),
    technicians: z.array(TechnicianSchema),
    auditEntries: z.array(AuditEntrySchema),
    lastImport: ImportResultSchema.nullable(),
  })
  .superRefine((state, ctx) => {
    const seen = new Set<string>()
    state.workOrders.forEach((order, i) => {
      if (seen.has(order.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['workOrders', i, 'id'],
          message: `Duplicate work order ID ${order.id}`,
        })
      }
      seen.add(order.id)
    })

    const technicianIds = new Set(state.technicians.map((t) => t.id))
    state.workOrders.forEach((order, i) => {
      if (order.technicianId !== null && !technicianIds.has(order.technicianId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['workOrders', i, 'technicianId'],
          message: `Work order ${order.id} is assigned to an unknown technician`,
        })
      }
    })
  })
