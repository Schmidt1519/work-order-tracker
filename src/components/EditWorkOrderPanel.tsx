import { allowedNextStatuses } from '../lib/status'
import type { AuditEntry, Technician, WorkOrder, WorkOrderFormValues } from '../lib/types'
import { AuditLog } from './AuditLog'
import { WorkOrderForm } from './WorkOrderForm'

type Props = {
  order: WorkOrder
  technicians: Technician[]
  auditEntries: AuditEntry[]
  onSave: (values: WorkOrderFormValues) => string[]
  onClose: () => void
}

/** Edit form plus the change history for one work order. */
export function EditWorkOrderPanel({ order, technicians, auditEntries, onSave, onClose }: Props) {
  const headingId = `edit-${order.id}-heading`

  return (
    <section className="panel" aria-labelledby={headingId}>
      <h2 id={headingId}>Edit {order.id}</h2>

      <WorkOrderForm
        // Start fresh if the order changes elsewhere (e.g. a status button) while open.
        key={order.lastModifiedDate}
        defaults={{
          customer: order.customer,
          town: order.town,
          issue: order.issue,
          priority: order.priority ?? undefined,
          technicianId: order.technicianId,
          status: order.status,
          createdOn: order.createdOn,
          dueOn: order.dueOn,
        }}
        technicians={technicians}
        statusOptions={[order.status, ...allowedNextStatuses(order.status)]}
        createdOnEditable={false}
        submitLabel="Save changes"
        onSave={onSave}
        onCancel={onClose}
      />

      <h3>History</h3>
      <AuditLog
        entries={auditEntries.filter((e) => e.workOrderId === order.id)}
        technicians={technicians}
      />
    </section>
  )
}
