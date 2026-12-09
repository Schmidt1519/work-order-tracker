import { PRIORITIES } from '../schemas/enums'
import {
  EMPTY_FILTERS,
  NO_PRIORITY,
  hasActiveFilters,
  type WorkOrderFilters,
} from '../lib/filters'
import { STATUSES } from '../lib/status'

type Props = {
  filters: WorkOrderFilters
  onChange: (filters: WorkOrderFilters) => void
  towns: string[]
  shown: number
  total: number
}

export function FilterBar({ filters, onChange, towns, shown, total }: Props) {
  const set = (patch: Partial<WorkOrderFilters>) => onChange({ ...filters, ...patch })

  return (
    <section className="filter-bar" aria-label="Search and filters">
      <label>
        Search
        <input
          type="search"
          value={filters.search}
          placeholder="ID, customer, town, issue, technician"
          onChange={(e) => set({ search: e.target.value })}
        />
      </label>

      <label>
        Status
        <select
          value={filters.status}
          onChange={(e) => set({ status: STATUSES.find((s) => s === e.target.value) ?? '' })}
        >
          <option value="">Any status</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>

      <label>
        Town
        <select value={filters.town} onChange={(e) => set({ town: e.target.value })}>
          <option value="">Any town</option>
          {towns.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </label>

      <label>
        Priority
        <select
          value={filters.priority}
          onChange={(e) => {
            const value = e.target.value
            set({
              priority:
                value === NO_PRIORITY ? NO_PRIORITY : (PRIORITIES.find((p) => p === value) ?? ''),
            })
          }}
        >
          <option value="">Any priority</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
          <option value={NO_PRIORITY}>No priority</option>
        </select>
      </label>

      <label>
        Sort by due date
        <select
          value={filters.sortDue}
          onChange={(e) => set({ sortDue: e.target.value === 'desc' ? 'desc' : 'asc' })}
        >
          <option value="asc">Earliest first</option>
          <option value="desc">Latest first</option>
        </select>
      </label>

      <button
        type="button"
        disabled={!hasActiveFilters(filters)}
        onClick={() => onChange({ ...EMPTY_FILTERS, sortDue: filters.sortDue })}
      >
        Clear filters
      </button>

      <p className="filter-count" aria-live="polite">
        Showing {shown} of {total} work orders
      </p>
    </section>
  )
}
