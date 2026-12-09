import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { UNREADABLE_SAVED_DATA } from './lib/appState'
import { TECHNICIAN_REQUIRED_MESSAGE } from './lib/status'
import { STORAGE_KEY } from './schemas/persistedState'

const TODAY = '2026-12-09'

function dataRows() {
  const table = screen.getByRole('table', { name: 'Work orders' })
  return within(table).getAllByRole('row').slice(1) // skip the header row
}

function rowFor(id: string) {
  const row = dataRows().find((r) => within(r).queryByRole('cell', { name: id }))
  if (!row) throw new Error(`no row for ${id}`)
  return row
}

beforeEach(() => {
  window.localStorage.clear()
})

describe('App', () => {
  it('renders the app heading', () => {
    render(<App today={TODAY} />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Work Order Tracker' }),
    ).toBeInTheDocument()
  })

  it('lists the 9 imported sample work orders', () => {
    render(<App today={TODAY} />)
    expect(dataRows()).toHaveLength(9)
    expect(within(rowFor('WO-1001')).getByText('T. Nguyen')).toBeInTheDocument()
  })

  it('flags open orders that are past due, but not Completed or Cancelled ones', () => {
    render(<App today={TODAY} />)
    const pastDue = dataRows()
      .filter((r) => within(r).queryByText('Past due'))
      .map((r) => within(r).getAllByRole('cell')[0].textContent)
    expect(pastDue).toEqual(['WO-1001', 'WO-1002', 'WO-1003', 'WO-1005', 'WO-1006', 'WO-1010'])
  })

  it('flags data issues on imported orders', () => {
    render(<App today={TODAY} />)
    expect(within(rowFor('WO-1005')).getByText('Priority is required')).toBeInTheDocument()
    expect(within(rowFor('WO-1008')).getByText(TECHNICIAN_REQUIRED_MESSAGE)).toBeInTheDocument()
    expect(
      within(rowFor('WO-1010')).getByText('Due date cannot be before the created date'),
    ).toBeInTheDocument()
  })

  it('shows the import report with the rejected duplicate', () => {
    render(<App today={TODAY} />)
    expect(screen.getByText(/Imported 9 rows,\s*rejected 1\./)).toBeInTheDocument()
    expect(
      screen.getByText(/Line 13 \(WO-1002\): Duplicate ID WO-1002: already imported from line 4/),
    ).toBeInTheDocument()
  })

  it('saves to localStorage and tells the user when saved data could not be read', () => {
    window.localStorage.setItem(STORAGE_KEY, '{broken')
    render(<App today={TODAY} />)
    expect(screen.getByRole('alert')).toHaveTextContent(UNREADABLE_SAVED_DATA)
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '')).toMatchObject({ version: 1 })
  })

  it('resets to sample data after confirming', async () => {
    window.localStorage.setItem(STORAGE_KEY, '{broken')
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<App today={TODAY} />)

    await userEvent.click(screen.getByRole('button', { name: 'Reset to sample data' }))

    expect(confirm).toHaveBeenCalled()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(dataRows()).toHaveLength(9)
    confirm.mockRestore()
  })
})
