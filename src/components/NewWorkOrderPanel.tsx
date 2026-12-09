import type { Technician, WorkOrderFormValues } from '../lib/types'
import { WorkOrderForm } from './WorkOrderForm'

type Props = {
  technicians: Technician[]
  /** Default created date, YYYY-MM-DD. */
  today: string
  onSave: (values: WorkOrderFormValues) => string[]
  onClose: () => void
}

/** Create form: same form and schema as editing. New orders start as New. */
export function NewWorkOrderPanel({ technicians, today, onSave, onClose }: Props) {
  return (
    <section className="panel" aria-labelledby="new-work-order-heading">
      <h2 id="new-work-order-heading">New work order</h2>
      <WorkOrderForm
        defaults={{ status: 'New', technicianId: null, createdOn: today }}
        technicians={technicians}
        statusOptions={['New']}
        createdOnEditable
        submitLabel="Create work order"
        onSave={onSave}
        onCancel={onClose}
      />
    </section>
  )
}
