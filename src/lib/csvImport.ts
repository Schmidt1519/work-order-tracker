import Papa from 'papaparse'
import { CSV_COLUMNS, CsvRowSchema, type CsvColumn, type CsvRow } from '../schemas/csvRow'
import { PRIORITIES } from '../schemas/enums'
import { WorkOrderSchema } from '../schemas/workOrder'
import { STATUSES } from './status'
import type {
  ImportChange,
  ImportedRow,
  ImportResult,
  RejectedRow,
  Technician,
  WorkOrder,
} from './types'

export type CsvImportOutcome =
  | { ok: true; workOrders: WorkOrder[]; technicians: Technician[]; report: ImportResult }
  | { ok: false; error: string }

/** One CSV record as PapaParse read it, with the file line it starts on. */
type RawRecord = { line: number; cells: string[]; parseErrors: string[] }

/** A record after split lines are joined back together. */
type JoinedRecord = RawRecord & { joins: { index: number; from: string; to: string }[] }

/**
 * Read work orders from CSV text. Every data row ends up either imported (with each
 * value that was cleaned up listed) or rejected (with plain-English reasons).
 * Nothing is dropped or changed silently.
 *
 * @param now ISO UTC timestamp used for `lastModifiedDate` and the report.
 */
export function importWorkOrdersCsv(text: string, now: string): CsvImportOutcome {
  const records = readRecords(text.replace(/^﻿/, ''))
  if (records.length === 0) {
    return { ok: false, error: 'The file is empty.' }
  }

  const header = records[0].cells.map((c) => c.trim().toLowerCase())
  const missing = CSV_COLUMNS.filter((c) => !header.includes(c))
  if (missing.length > 0) {
    return {
      ok: false,
      error: `The file is missing required column(s): ${missing.join(', ')}.`,
    }
  }

  const imported: ImportedRow[] = []
  const rejected: RejectedRow[] = []
  const importedById = new Map<string, ImportedRow>()
  const technicians = new Map<string, Technician>()

  for (const record of joinSplitRows(records.slice(1), header.length)) {
    const raw = rawValues(header, record.cells)

    if (record.parseErrors.length > 0 || record.cells.length !== header.length) {
      const reasons = record.parseErrors.map((e) => `Could not read this row: ${e}`)
      if (record.cells.length !== header.length) {
        reasons.push(
          `Row has ${record.cells.length} values but the file has ${header.length} columns.`,
        )
      }
      rejected.push({ rowNumber: record.line, raw, reasons })
      continue
    }

    const row = CsvRowSchema.parse(raw)
    const changes: ImportChange[] = record.joins.map((join) => ({
      field: header[join.index],
      from: join.from,
      to: join.to,
      reason: 'Joined a value that was split across two lines',
    }))
    const candidate = cleanRow(row, changes, now)

    const result = WorkOrderSchema.safeParse(candidate)
    const reasons = result.success ? [] : unique(result.error.issues.map((i) => i.message))

    const firstWithId = importedById.get(candidate.id)
    if (firstWithId) {
      const same = result.success && sameDetails(firstWithId.workOrder, result.data)
      reasons.push(
        `Duplicate ID ${candidate.id}: already imported from line ${firstWithId.rowNumber}` +
          (same ? ' with the same details.' : ' with different details. The first one was kept.'),
      )
    }

    if (!result.success || reasons.length > 0) {
      rejected.push({ rowNumber: record.line, raw, reasons })
      continue
    }

    const workOrder = result.data
    const technicianName = cleanName(row.assigned_to)
    if (workOrder.technicianId && technicianName && !technicians.has(workOrder.technicianId)) {
      technicians.set(workOrder.technicianId, {
        id: workOrder.technicianId,
        name: technicianName,
        active: true,
      })
    }

    const importedRow: ImportedRow = { rowNumber: record.line, workOrder, changes }
    imported.push(importedRow)
    importedById.set(workOrder.id, importedRow)
  }

  return {
    ok: true,
    workOrders: imported.map((r) => r.workOrder),
    technicians: [...technicians.values()],
    report: { importedAt: now, imported, rejected },
  }
}

/** Stable technician ID from a name, e.g. "T. Nguyen" -> "tech-t-nguyen". */
export function technicianIdFor(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `tech-${slug}`
}

// ---------------------------------------------------------------------------
// Reading

/** Parse with PapaParse, keeping the file line each record starts on. */
function readRecords(text: string): RawRecord[] {
  const records: RawRecord[] = []
  let rowStart = 0
  let scanned = 0
  let line = 1

  Papa.parse<string[]>(text, {
    skipEmptyLines: 'greedy',
    step: (result) => {
      // PapaParse reports where each row ends; skip the blank lines it skipped.
      let start = rowStart
      while (start < text.length && /\s/.test(text[start])) start++
      for (; scanned < start; scanned++) {
        if (text[scanned] === '\n') line++
      }
      records.push({
        line,
        cells: result.data,
        parseErrors: result.errors.map((e) => e.message),
      })
      rowStart = result.meta.cursor
    },
  })

  return records
}

/**
 * Join records that a line break split in two, e.g. `...,In Progress,T.` followed by
 * `Nguyen,2026-11-02,2026-11-04`. A short record is joined with the next one only when
 * that one is short too and together they make up at most a full row.
 */
function joinSplitRows(records: RawRecord[], width: number): JoinedRecord[] {
  const joined: JoinedRecord[] = []

  for (let i = 0; i < records.length; i++) {
    const current: JoinedRecord = { ...records[i], cells: [...records[i].cells], joins: [] }

    while (
      current.cells.length < width &&
      i + 1 < records.length &&
      records[i + 1].cells.length < width &&
      current.cells.length + records[i + 1].cells.length - 1 <= width
    ) {
      const next = records[++i]
      const index = current.cells.length - 1
      const before = current.cells[index]
      const after = next.cells[0]
      const value = [before.trim(), after.trim()].filter(Boolean).join(' ')

      current.cells = [...current.cells.slice(0, index), value, ...next.cells.slice(1)]
      current.parseErrors = [...current.parseErrors, ...next.parseErrors]
      current.joins.push({ index, from: `${before}\n${after}`, to: value })
    }

    joined.push(current)
  }

  return joined
}

/** The row as read, keyed by column name (extra values keyed by position). */
function rawValues(header: string[], cells: string[]): Record<string, string> {
  return Object.fromEntries(cells.map((cell, i) => [header[i] ?? `column ${i + 1}`, cell]))
}

// ---------------------------------------------------------------------------
// Cleaning: every change is recorded in `changes`.

function cleanRow(row: CsvRow, changes: ImportChange[], now: string) {
  const text = (column: CsvColumn) => {
    const value = collapseSpaces(row[column])
    if (value !== row[column]) {
      changes.push({ field: column, from: row[column], to: value, reason: 'Removed extra spaces' })
    }
    return value
  }

  const technician = () => {
    const name = cleanName(row.assigned_to)
    const alreadyJoined = changes.some((c) => c.field === 'assigned_to')
    if (name !== null && name !== row.assigned_to && !alreadyJoined) {
      changes.push({ field: 'assigned_to', from: row.assigned_to, to: name, reason: 'Removed extra spaces' })
    }
    return name === null ? null : technicianIdFor(name)
  }

  // Cleaned in CSV column order, so the report lists changes in that order.
  const id = text('id')
  const customer = text('customer')
  const town = text('town')
  const issue = text('issue')
  const priority = matchOption('priority', row.priority, PRIORITIES, changes)
  const status = matchOption('status', row.status, STATUSES, changes)
  const technicianId = technician()
  const createdOn = cleanDate('created', row.created, changes)
  const dueOn = cleanDate('due', row.due, changes)

  return {
    id,
    technicianId,
    customer,
    town,
    issue,
    priority,
    status,
    createdOn,
    dueOn,
    completedOn: null,
    lastModifiedDate: now,
  }
}

/**
 * Match a value to an allowed option ignoring case, spaces, hyphens and underscores
 * ("medium" -> "Medium", "In progress" -> "In Progress"). Blank -> null.
 * An unknown value is returned unchanged so the schema rejects it with its message.
 */
function matchOption(
  column: CsvColumn,
  raw: string,
  options: readonly string[],
  changes: ImportChange[],
): string | null {
  const value = raw.trim()
  if (value === '') return null

  const key = (s: string) => s.toLowerCase().replace(/[\s_-]+/g, '')
  const match = options.find((option) => key(option) === key(value))
  if (match === undefined) return value

  if (match !== raw) {
    changes.push({ field: column, from: raw, to: match, reason: 'Matched to the standard value' })
  }
  return match
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const US_DATE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/

/**
 * Dates must end up as YYYY-MM-DD. MM/DD/YYYY (US order, as in the sample) is converted.
 * Anything else is returned unchanged so the schema rejects it with its message.
 */
function cleanDate(column: CsvColumn, raw: string, changes: ImportChange[]): string {
  const value = raw.trim()
  if (ISO_DATE.test(value)) {
    if (value !== raw) {
      changes.push({ field: column, from: raw, to: value, reason: 'Removed extra spaces' })
    }
    return value
  }

  const us = US_DATE.exec(value)
  if (!us) return value

  const [, month, day, year] = us
  const iso = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
  changes.push({ field: column, from: raw, to: iso, reason: 'Converted from MM/DD/YYYY' })
  return iso
}

function cleanName(raw: string): string | null {
  const value = collapseSpaces(raw)
  return value === '' ? null : value
}

function collapseSpaces(value: string): string {
  return value.trim().replace(/\s+/g, ' ')
}

/** Both orders come from the same import (same `now`) and schema, so key order and timestamps match. */
function sameDetails(a: WorkOrder, b: WorkOrder): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

function unique(values: string[]): string[] {
  return [...new Set(values)]
}
