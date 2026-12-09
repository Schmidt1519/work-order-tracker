import { useState } from 'react'
import './App.css'
import { FilterBar } from './components/FilterBar'
import { ImportReport } from './components/ImportReport'
import { useAppState } from './components/useAppState'
import { WorkOrderTable } from './components/WorkOrderTable'
import { EMPTY_FILTERS, applyFilters, townOptions } from './lib/filters'
import { todayIso } from './lib/pastDue'

type Props = {
  /** Injected in tests so past-due flags don't depend on the real date. */
  today?: string
}

function App({ today = todayIso() }: Props) {
  const { state, notice, resetToSample } = useAppState()
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const visible = applyFilters(state.workOrders, filters, state.technicians)

  const onReset = () => {
    if (window.confirm('Replace all work orders and the audit log with the sample data?')) {
      resetToSample()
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
      />

      {state.lastImport && <ImportReport report={state.lastImport} />}
    </main>
  )
}

export default App
