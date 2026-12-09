import { useState } from 'react'
import './App.css'
import { FilterBar } from './components/FilterBar'
import { ImportReport } from './components/ImportReport'
import { useAppState } from './components/useAppState'
import { WorkOrderTable } from './components/WorkOrderTable'
import { EMPTY_FILTERS, applyFilters, townOptions } from './lib/filters'
import { todayIso } from './lib/pastDue'
import type { Status } from './lib/types'

type Props = {
  /** Injected in tests so past-due flags don't depend on the real date. */
  today?: string
}

function App({ today = todayIso() }: Props) {
  const { state, notice, resetToSample, update } = useAppState()
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [rowErrors, setRowErrors] = useState<Record<string, string[]>>({})
  const visible = applyFilters(state.workOrders, filters, state.technicians)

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
    }
  }

  return (
    <main>
      <header className="app-header">
        <h1>Work Order Tracker</h1>
        <button type="button" onClick={onReset}>
          Reset to sample data
        </button>
      </header>

      {notice && <p role="alert">{notice}</p>}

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
        rowErrors={rowErrors}
      />

      {state.lastImport && <ImportReport report={state.lastImport} />}
    </main>
  )
}

export default App
