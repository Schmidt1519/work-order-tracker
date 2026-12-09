import type { AuditEntry, Technician } from '../lib/types'

const FIELD_LABELS: Record<string, string> = {
  customer: 'Customer',
  town: 'Town',
  issue: 'Issue',
  priority: 'Priority',
  status: 'Status',
  technicianId: 'Technician',
  createdOn: 'Created',
  dueOn: 'Due',
  completedOn: 'Completed',
}

type Props = {
  /** Entries for one work order. */
  entries: AuditEntry[]
  technicians: Technician[]
}

/** The change history for one work order, newest first. */
export function AuditLog({ entries, technicians }: Props) {
  const names = new Map(technicians.map((t) => [t.id, t.name]))

  const show = (field: string, value: string | null) => {
    if (value === null) return '(empty)'
    return field === 'technicianId' ? (names.get(value) ?? value) : value
  }

  if (entries.length === 0) {
    return (
      <p>
        No changes yet. Values cleaned up when the CSV was imported are listed in the import report.
      </p>
    )
  }

  const newestFirst = [...entries].reverse()

  return (
    <table className="audit-log">
      <caption>Change history</caption>
      <thead>
        <tr>
          <th scope="col">When</th>
          <th scope="col">Who</th>
          <th scope="col">Field</th>
          <th scope="col">Old value</th>
          <th scope="col">New value</th>
        </tr>
      </thead>
      <tbody>
        {newestFirst.map((entry) => (
          <tr key={entry.id}>
            <td>
              <time dateTime={entry.changedAt}>{new Date(entry.changedAt).toLocaleString()}</time>
            </td>
            <td>{entry.actor}</td>
            <td>{FIELD_LABELS[entry.field] ?? entry.field}</td>
            <td>{show(entry.field, entry.oldValue)}</td>
            <td>{show(entry.field, entry.newValue)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
