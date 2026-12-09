import { useState } from 'react'
import './App.css'
import { EditWorkOrderPanel } from './components/EditWorkOrderPanel'
import { FilterBar } from './components/FilterBar'
import { NewWorkOrderPanel } from './components/NewWorkOrderPanel'
import { SummaryPanel } from './components/SummaryPanel'
import { ImportReport } from './components/ImportReport'
import { useAppState } from './components/useAppState'
import { WorkOrderTable } from './components/WorkOrderTable'
import { EMPTY_FILTERS, applyFilters, townOptions } from './lib/filters'
import { todayIso } from './lib/pastDue'
import { summarize } from './lib/summary'
import type { Status, WorkOrderFormValues } from './lib/types'

type Props = {
  /** Injected in tests so past-due flags don't depend on the real date. */
  today?: string
}

function App({ today = todayIso() }: Props) {
  const { state, notice, resetToSample, update, create } = useAppState()
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [rowErrors, setRowErrors] = useState<Record<string, string[]>>({})
  // Only one panel is open at a time: the new-order form or one order's edit form.
  const [panel, setPanel] = useState<{ mode: 'new' } | { mode: 'edit'; id: string } | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const visible = applyFilters(state.workOrders, filters, state.technicians)
  const editing =
    panel?.mode === 'edit' ? (state.workOrders.find((o) => o.id === panel.id) ?? null) : null

  const openPanel = (next: typeof panel) => {
    setPanel(next)
    setMessage(null)
  }

  const onCreate = (values: WorkOrderFormValues): string[] => {
    const result = create(values)
    if (!result.ok) return result.errors
    setPanel(null)
    setMessage(`Created ${result.id}.`)
    return []
  }

  const onSaveEdit = (id: string, values: WorkOrderFormValues): string[] => {
    const result = update(id, values)
    if (!result.ok) return result.errors
    setRowErrors((prev) => ({ ...prev, [id]: [] }))
    setPanel(null)
    setMessage(`Saved ${id}.`)
    return []
  }

  const onChangeStatus = (id: string, to: Status) => {
    if (to === 'Cancelled' && !window.confirm(`Cancel work order ${id}? This cannot be undone.`)) {
      return
    }
    const result = update(id, { status: to })
    setRowErrors((prev) => ({ ...prev, [id]: result.ok ? [] : result.errors }))
  }

  const onReset = () => {
    if (window.confirm('Replace all work orders and the audit log with the sample data?')) {
      resetToSample()
      setRowErrors({})
      setPanel(null)
      setMessage(null)
    }
  }

  return (
    <main>
      <header className="app-header">
        <h1>Work Order Tracker</h1>
        <div className="header-buttons">
          <button type="button" onClick={() => openPanel({ mode: 'new' })}>
            New work order
          </button>
          <button type="button" onClick={onReset}>
            Reset to sample data
          </button>
        </div>
      </header>

      {notice && <p role="alert">{notice}</p>}
      {message && <p role="status">{message}</p>}

      {panel?.mode === 'new' && (
        <NewWorkOrderPanel
          technicians={state.technicians}
          today={today}
          onSave={onCreate}
          onClose={() => setPanel(null)}
        />
      )}

      {editing && (
        <EditWorkOrderPanel
          key={editing.id}
          order={editing}
          technicians={state.technicians}
          auditEntries={state.auditEntries}
          onSave={(values) => onSaveEdit(editing.id, values)}
          onClose={() => setPanel(null)}
        />
      )}

      <SummaryPanel summary={summarize(state.workOrders, today)} />

      <FilterBar
        filters={filters}
        onChange={setFilters}
        towns={townOptions(state.workOrders)}
        shown={visible.length}
        total={state.workOrders.length}
      />

      <WorkOrderTable
        orders={visible}
        technicians={state.technicians}
        today={today}
        emptyMessage={
          state.workOrders.length === 0 ? 'No work orders.' : 'No work orders match these filters.'
        }
        onChangeStatus={onChangeStatus}
        onEdit={(id) => openPanel({ mode: 'edit', id })}
        rowErrors={rowErrors}
      />

      {state.lastImport && <ImportReport report={state.lastImport} />}
    </main>
  )
}

export default App
