import { dataIssues } from '../lib/dataIssues'
import { isPastDue } from '../lib/pastDue'
import { STATUS_ACTION_LABELS, allowedNextStatuses, checkTransition } from '../lib/status'
import type { Status, Technician, WorkOrder } from '../lib/types'

type Props = {
  orders: WorkOrder[]
  technicians: Technician[]
  today: string
  emptyMessage?: string
  onChangeStatus: (id: string, to: Status) => void
  onEdit: (id: string) => void
  /** Errors from the last failed change, by work order ID. */
  rowErrors?: Record<string, string[]>
}

/** Buttons for only the moves src/lib/status.ts allows; blocked moves say why. */
function StatusActions({
  order,
  onChangeStatus,
}: {
  order: WorkOrder
  onChangeStatus: Props['onChangeStatus']
}) {
  const moves = allowedNextStatuses(order.status)
  if (moves.length === 0) return <>—</>

  return (
    <div className="status-actions">
      {moves.map((to) => {
        const check = checkTransition(order.status, { status: to, technicianId: order.technicianId })
        return (
          <span key={to}>
            <button type="button" disabled={!check.ok} onClick={() => onChangeStatus(order.id, to)}>
              {STATUS_ACTION_LABELS[to]}
            </button>
            {!check.ok && <small className="blocked-reason">{check.reason}</small>}
          </span>
        )
      })}
    </div>
  )
}

export function WorkOrderTable({
  orders,
  technicians,
  today,
  emptyMessage = 'No work orders.',
  onChangeStatus,
  onEdit,
  rowErrors = {},
}: Props) {
  const technicianName = new Map(technicians.map((t) => [t.id, t.name]))

  if (orders.length === 0) {
    return <p>{emptyMessage}</p>
  }

  return (
    <table>
      <caption>Work orders</caption>
      <thead>
        <tr>
          <th scope="col">ID</th>
          <th scope="col">Customer</th>
          <th scope="col">Town</th>
          <th scope="col">Issue</th>
          <th scope="col">Priority</th>
          <th scope="col">Status</th>
          <th scope="col">Technician</th>
          <th scope="col">Created</th>
          <th scope="col">Due</th>
          <th scope="col">Flags</th>
          <th scope="col">Actions</th>
        </tr>
      </thead>
      <tbody>
        {orders.map((order) => (
          <tr key={order.id}>
            <td>{order.id}</td>
            <td>{order.customer}</td>
            <td>{order.town}</td>
            <td>{order.issue}</td>
            <td>{order.priority ?? '—'}</td>
            <td>{order.status}</td>
            <td>
              {order.technicianId === null
                ? '—'
                : (technicianName.get(order.technicianId) ?? order.technicianId)}
            </td>
            <td>{order.createdOn}</td>
            <td>{order.dueOn}</td>
            <td>
              {isPastDue(order, today) && <span className="badge badge-overdue">Past due</span>}
              {dataIssues(order).map((issue) => (
                <span key={issue.field} className="badge badge-issue" title="Data issue">
                  {issue.message}
                </span>
              ))}
            </td>
            <td>
              <button type="button" className="edit-button" onClick={() => onEdit(order.id)}>
                Edit
              </button>
              <StatusActions order={order} onChangeStatus={onChangeStatus} />
              {(rowErrors[order.id] ?? []).length > 0 && (
                <p role="alert" className="row-error">
                  {rowErrors[order.id].join(' ')}
                </p>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
