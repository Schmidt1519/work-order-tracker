import { useEffect, useReducer, useState } from 'react'
import { appReducer, loadState, saveState } from '../lib/appState'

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

  return { state, notice, resetToSample }
}
