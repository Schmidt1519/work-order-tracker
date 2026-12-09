import { STATUSES } from '../lib/status'
import type { WorkOrderSummary } from '../lib/summary'

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

export function SummaryPanel({ summary }: { summary: WorkOrderSummary }) {
  const { averageDaysOpen, completedCounted, estimatedCount, excludedCount } = summary

  const notes: string[] = []
  if (estimatedCount > 0) {
    notes.push(
      `${plural(estimatedCount, 'order')} had no completion date, so the due date was used (estimate)`,
    )
  }
  if (excludedCount > 0) {
    notes.push(`${plural(excludedCount, 'order')} left out because the dates are invalid`)
  }

  return (
    <section className="summary" aria-labelledby="summary-heading">
      <h2 id="summary-heading">Summary</h2>
      <dl>
        {STATUSES.map((status) => (
          <div key={status}>
            <dt>{status}</dt>
            <dd>{summary.byStatus[status]}</dd>
          </div>
        ))}
        <div>
          <dt>Past due</dt>
          <dd>{summary.pastDue}</dd>
        </div>
        <div>
          <dt>Average days open (Completed)</dt>
          <dd>
            {averageDaysOpen === null ? '—' : averageDaysOpen.toFixed(1)}
            <small>
              {' '}
              ({completedCounted === 0 ? 'no completed orders' : `from ${plural(completedCounted, 'order')}`}
              {notes.length > 0 ? `; ${notes.join('; ')}` : ''})
            </small>
          </dd>
        </div>
      </dl>
    </section>
  )
}
