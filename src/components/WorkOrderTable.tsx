import { dataIssues } from '../lib/dataIssues'
import { isPastDue } from '../lib/pastDue'
import type { Technician, WorkOrder } from '../lib/types'

type Props = {
  orders: WorkOrder[]
  technicians: Technician[]
  today: string
  emptyMessage?: string
}

export function WorkOrderTable({
  orders,
  technicians,
  today,
  emptyMessage = 'No work orders.',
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
          </tr>
        ))}
      </tbody>
    </table>
  )
}
