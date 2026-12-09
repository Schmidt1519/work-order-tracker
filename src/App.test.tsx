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
      .sort() // this test is about which orders are flagged, not list order
    expect(pastDue).toEqual(['WO-1001', 'WO-1002', 'WO-1003', 'WO-1005', 'WO-1006', 'WO-1010'])
  })

  describe('search, filter and sort', () => {
    const firstColumn = () => dataRows().map((r) => within(r).getAllByRole('cell')[0].textContent)

    it('sorts by due date, earliest first, by default', () => {
      render(<App today={TODAY} />)
      expect(firstColumn()[0]).toBe('WO-1004')
      expect(firstColumn().at(-1)).toBe('WO-1009')
    })

    it('narrows the list as you type a search', async () => {
      render(<App today={TODAY} />)
      await userEvent.type(screen.getByRole('searchbox', { name: 'Search' }), 'maple')
      expect(firstColumn()).toEqual(['WO-1002'])
      expect(screen.getByText('Showing 1 of 9 work orders')).toBeInTheDocument()
    })

    it('filters by status, town and priority, and clears them', async () => {
      render(<App today={TODAY} />)
      await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'Scheduled')
      expect(firstColumn()).toEqual(['WO-1010', 'WO-1005', 'WO-1003'])

      await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Town' }), 'Newton')
      expect(firstColumn()).toEqual(['WO-1003'])

      await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Priority' }), 'High')
      expect(screen.getByText('No work orders match these filters.')).toBeInTheDocument()

      await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
      expect(firstColumn()).toHaveLength(9)
      expect(screen.getByRole('button', { name: 'Clear filters' })).toBeDisabled()
    })

    it('finds orders with no priority', async () => {
      render(<App today={TODAY} />)
      await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Priority' }), 'No priority')
      expect(firstColumn()).toEqual(['WO-1005'])
    })

    it('sorts latest due first', async () => {
      render(<App today={TODAY} />)
      await userEvent.selectOptions(
        screen.getByRole('combobox', { name: 'Sort by due date' }),
        'Latest first',
      )
      expect(firstColumn()[0]).toBe('WO-1009')
    })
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

  describe('status flow', () => {
    const statusOf = (id: string) => within(rowFor(id)).getAllByRole('cell')[5].textContent
    const button = (id: string, name: string) => within(rowFor(id)).getByRole('button', { name })
    const buttonNames = (id: string) =>
      within(rowFor(id))
        .queryAllByRole('button')
        .map((b) => b.textContent)

    it('offers only the moves the status rules allow', () => {
      render(<App today={TODAY} />)
      expect(buttonNames('WO-1002')).toEqual(['Schedule', 'Cancel']) // New
      expect(buttonNames('WO-1003')).toEqual(['Start work', 'Cancel']) // Scheduled
      expect(buttonNames('WO-1001')).toEqual(['Complete', 'Cancel']) // In Progress
      expect(buttonNames('WO-1004')).toEqual(['Cancel']) // Completed
      expect(buttonNames('WO-1009')).toEqual([]) // Cancelled
    })

    it('moves an order forward one step at a time', async () => {
      render(<App today={TODAY} />)
      await userEvent.click(button('WO-1003', 'Start work'))
      expect(statusOf('WO-1003')).toBe('In Progress')
      await userEvent.click(button('WO-1003', 'Complete'))
      expect(statusOf('WO-1003')).toBe('Completed')
      expect(within(rowFor('WO-1003')).queryByText('Past due')).not.toBeInTheDocument()
    })

    it('disables Complete when no technician is assigned, and says why', async () => {
      render(<App today={TODAY} />)
      await userEvent.click(button('WO-1002', 'Schedule'))
      await userEvent.click(button('WO-1002', 'Start work'))
      expect(button('WO-1002', 'Complete')).toBeDisabled()
      expect(within(rowFor('WO-1002')).getByText(TECHNICIAN_REQUIRED_MESSAGE)).toBeInTheDocument()
    })

    it('asks before cancelling, and does nothing if declined', async () => {
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
      render(<App today={TODAY} />)
      await userEvent.click(button('WO-1002', 'Cancel'))
      expect(statusOf('WO-1002')).toBe('New')

      confirm.mockReturnValue(true)
      await userEvent.click(button('WO-1002', 'Cancel'))
      expect(statusOf('WO-1002')).toBe('Cancelled')
      expect(buttonNames('WO-1002')).toEqual([])
      confirm.mockRestore()
    })

    it('saves the change and its audit entry together', async () => {
      render(<App today={TODAY} />)
      await userEvent.click(button('WO-1002', 'Schedule'))
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}')
      expect(saved.workOrders.find((o: { id: string }) => o.id === 'WO-1002').status).toBe('Scheduled')
      expect(saved.auditEntries).toMatchObject([
        { workOrderId: 'WO-1002', field: 'status', oldValue: 'New', newValue: 'Scheduled' },
      ])
    })
  })
})
