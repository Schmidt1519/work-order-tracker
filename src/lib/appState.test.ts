import { describe, expect, it } from 'vitest'
import { STORAGE_KEY } from '../schemas/persistedState'
import {
  UNREADABLE_SAVED_DATA,
  appReducer,
  loadState,
  sampleState,
  saveState,
} from './appState'

const NOW = '2026-12-09T16:41:00Z'

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  }
}

describe('sampleState', () => {
  it('imports the bundled sample with an empty audit log', () => {
    const state = sampleState(NOW)
    expect(state.version).toBe(1)
    expect(state.workOrders).toHaveLength(9)
    expect(state.technicians).toHaveLength(2)
    expect(state.auditEntries).toEqual([])
    expect(state.lastImport?.rejected).toHaveLength(1)
  })
})

describe('loadState / saveState', () => {
  it('starts from the sample when nothing is saved', () => {
    const { state, notice } = loadState(memoryStorage(), NOW)
    expect(state).toEqual(sampleState(NOW))
    expect(notice).toBeNull()
  })

  it('round-trips saved state under the workorders.v1 key', () => {
    const storage = memoryStorage()
    const state = sampleState(NOW)
    state.workOrders[0] = { ...state.workOrders[0], customer: 'Edited Customer' }
    saveState(storage, state)

    expect(storage.getItem(STORAGE_KEY)).not.toBeNull()
    expect(loadState(storage, '2027-01-01T00:00:00Z')).toEqual({ state, notice: null })
  })

  it.each([
    ['invalid JSON', '{not json'],
    ['the wrong version', JSON.stringify({ ...sampleState(NOW), version: 2 })],
    ['an invalid work order', JSON.stringify({ ...sampleState(NOW), workOrders: [{ id: '' }] })],
  ])('falls back to the sample and says so when saved data has %s', (_label, saved) => {
    const { state, notice } = loadState(memoryStorage({ [STORAGE_KEY]: saved }), NOW)
    expect(state).toEqual(sampleState(NOW))
    expect(notice).toBe(UNREADABLE_SAVED_DATA)
  })
})

describe('appReducer', () => {
  it('resetToSample replaces everything with fresh sample data', () => {
    const edited = { ...sampleState(NOW), workOrders: [] }
    const later = '2026-12-10T08:00:00Z'
    expect(appReducer(edited, { type: 'resetToSample', now: later })).toEqual(sampleState(later))
  })
})
