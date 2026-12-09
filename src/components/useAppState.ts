import { useEffect, useReducer, useState } from 'react'
import { appReducer, loadState, saveState } from '../lib/appState'
import { todayIso } from '../lib/pastDue'
import type { WorkOrderFormValues } from '../lib/types'
import { createWorkOrder, type CreateResult } from '../lib/workOrderCreate'
import { updateWorkOrder, type UpdateResult, type WorkOrderPatch } from '../lib/workOrderUpdate'

/** Until the optional role switcher exists, every change is made as the dispatcher. */
const ACTOR = 'dispatcher'

/** App state backed by localStorage. Loads once, saves after every change. */
export function useAppState() {
  const [initial] = useState(() => loadState(window.localStorage, new Date().toISOString()))
  const [state, dispatch] = useReducer(appReducer, initial.state)
  const [notice, setNotice] = useState(initial.notice)

  useEffect(() => {
    saveState(window.localStorage, state)
  }, [state])

  const resetToSample = () => {
    dispatch({ type: 'resetToSample', now: new Date().toISOString() })
    setNotice(null)
  }

  /** Change an existing order. The order and its audit entries are saved together or not at all. */
  const update = (id: string, patch: WorkOrderPatch): UpdateResult => {
    const result = updateWorkOrder(state, id, patch, {
      actor: ACTOR,
      now: new Date().toISOString(),
      today: todayIso(),
    })
    if (result.ok) dispatch({ type: 'commit', state: result.state })
    return result
  }

  /** Add a new order. Saved only if the values and the resulting state are valid. */
  const create = (values: WorkOrderFormValues): CreateResult => {
    const result = createWorkOrder(state, values, { now: new Date().toISOString() })
    if (result.ok) dispatch({ type: 'commit', state: result.state })
    return result
  }

  return { state, notice, resetToSample, update, create }
}
