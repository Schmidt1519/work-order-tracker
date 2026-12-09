import './App.css'
import { ImportReport } from './components/ImportReport'
import { useAppState } from './components/useAppState'
import { WorkOrderTable } from './components/WorkOrderTable'
import { todayIso } from './lib/pastDue'

type Props = {
  /** Injected in tests so past-due flags don't depend on the real date. */
  today?: string
}

function App({ today = todayIso() }: Props) {
  const { state, notice, resetToSample } = useAppState()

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

      <WorkOrderTable orders={state.workOrders} technicians={state.technicians} today={today} />

      {state.lastImport && <ImportReport report={state.lastImport} />}
    </main>
  )
}

export default App
