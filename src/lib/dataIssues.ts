import { workOrderRuleIssues } from '../schemas/workOrder'
import { technicianRequiredIssue } from './status'
import type { WorkOrder } from './types'

export type DataIssue = { field: 'priority' | 'dueOn' | 'technicianId'; message: string }

/**
 * Business rules a stored order currently breaks (usually imported data).
 * Worked out from the order each time, never stored, so fixing the order clears the flag.
 */
export function dataIssues(order: WorkOrder): DataIssue[] {
  const issues: DataIssue[] = [...workOrderRuleIssues(order)]
  const technician = technicianRequiredIssue(order)
  if (technician) issues.push({ field: 'technicianId', message: technician })
  return issues
}
