import type { ImportResult } from '../lib/types'

const show = (value: string | null) => (value === null ? '(empty)' : JSON.stringify(value))

export function ImportReport({ report }: { report: ImportResult }) {
  const cleaned = report.imported.filter((row) => row.changes.length > 0)

  return (
    <section aria-labelledby="import-report-heading">
      <h2 id="import-report-heading">Last import</h2>
      <p>
        Imported {report.imported.length} {report.imported.length === 1 ? 'row' : 'rows'},
        rejected {report.rejected.length}.
      </p>

      {report.rejected.length > 0 && (
        <>
          <h3>Rejected rows</h3>
          <ul>
            {report.rejected.map((row) => (
              <li key={row.rowNumber}>
                Line {row.rowNumber}
                {typeof row.raw.id === 'string' && row.raw.id !== '' ? ` (${row.raw.id})` : ''}:{' '}
                {row.reasons.join(' ')}
              </li>
            ))}
          </ul>
        </>
      )}

      {cleaned.length > 0 && (
        <details>
          <summary>Values cleaned up on import ({cleaned.length} rows)</summary>
          <ul>
            {cleaned.map((row) => (
              <li key={row.rowNumber}>
                Line {row.rowNumber} ({row.workOrder.id}):
                <ul>
                  {row.changes.map((change, i) => (
                    <li key={i}>
                      {change.field}: {show(change.from)} → {show(change.to)} ({change.reason})
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
