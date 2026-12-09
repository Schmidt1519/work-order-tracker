import sampleCsv from '../data/sample.csv?raw'
import { PersistedStateSchema, STORAGE_KEY } from '../schemas/persistedState'
import { importWorkOrdersCsv } from './csvImport'
import type { PersistedState } from './types'

export type AppState = PersistedState

export type AppAction =
  | { type: 'resetToSample'; now: string }
  /** Swap in a state already built and validated by updateWorkOrder. */
  | { type: 'commit'; state: AppState }

export const UNREADABLE_SAVED_DATA =
  'Saved data could not be read, so the sample data was loaded instead.'

/** A fresh state built from the bundled sample CSV. */
export function sampleState(now: string): AppState {
  const outcome = importWorkOrdersCsv(sampleCsv, now)
  if (!outcome.ok) {
    // The sample is bundled with the app, so this only happens if someone breaks the file.
    throw new Error(`The bundled sample CSV could not be imported: ${outcome.error}`)
  }
  return {
    version: 1,
    workOrders: outcome.workOrders,
    technicians: outcome.technicians,
    auditEntries: [],
    lastImport: outcome.report,
  }
}

/**
 * Load saved state. With nothing saved, start from the sample. Saved data that fails
 * PersistedStateSchema is not used; the notice tells the user it was replaced.
 */
export function loadState(
  storage: Pick<Storage, 'getItem'>,
  now: string,
): { state: AppState; notice: string | null } {
  const saved = storage.getItem(STORAGE_KEY)
  if (saved === null) return { state: sampleState(now), notice: null }

  try {
    const parsed = PersistedStateSchema.safeParse(JSON.parse(saved))
    if (parsed.success) return { state: parsed.data, notice: null }
  } catch {
    // Not valid JSON: fall through to the sample.
  }
  return { state: sampleState(now), notice: UNREADABLE_SAVED_DATA }
}

export function saveState(storage: Pick<Storage, 'setItem'>, state: AppState): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function appReducer(_state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'resetToSample':
      return sampleState(action.now)
    case 'commit':
      return action.state
  }
}
