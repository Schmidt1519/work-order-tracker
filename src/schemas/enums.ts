import { z } from 'zod'
import { STATUSES } from '../lib/status'

// Stored values use exactly this spelling and case. Normalizing messy CSV
// values (e.g. "medium", "In progress") happens in the CSV layer, not here.

export const PRIORITIES = ['Low', 'Medium', 'High'] as const
export const ROLES = ['dispatcher', 'technician', 'admin'] as const

export const StatusSchema = z.enum(STATUSES, {
  error: `Status must be one of: ${STATUSES.join(', ')}`,
})

export const PrioritySchema = z.enum(PRIORITIES, {
  error: (issue) =>
    issue.input === undefined || issue.input === null || issue.input === ''
      ? 'Priority is required'
      : `Priority must be one of: ${PRIORITIES.join(', ')}`,
})

export const RoleSchema = z.enum(ROLES, {
  error: `Role must be one of: ${ROLES.join(', ')}`,
})
