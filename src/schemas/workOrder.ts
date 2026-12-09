import { z } from 'zod'
import { PrioritySchema, StatusSchema } from './enums'
import { isoDate, isoTimestamp, requiredText } from './primitives'

/**
 * A work order as stored. Shared by the CSV import and the form, so field rules
 * (required text, enum spelling, real dates) are defined once.
 *
 * `priority` is nullable here on purpose: rows imported without a priority are
 * loaded and flagged rather than rejected (see docs/ASSUMPTIONS.md). The form
 * requires it, using the same PrioritySchema and message.
 *
 * "Completed needs a technician" is NOT here: it depends on the order's current
 * status, so it lives in src/lib/status.ts (see CLAUDE.md).
 */
export const WorkOrderSchema = z.object({
  id: requiredText('ID'),
  technicianId: requiredText('Technician').nullable(),
  customer: requiredText('Customer'),
  town: requiredText('Town'),
  issue: requiredText('Issue'),
  priority: PrioritySchema.nullable(),
  status: StatusSchema,
  createdOn: isoDate('Created date'),
  dueOn: isoDate('Due date'),
  completedOn: isoDate('Completed date').nullable(),
  lastModifiedDate: isoTimestamp('Last modified date'),
})

export type RuleIssue = { field: 'priority' | 'dueOn'; message: string }

/**
 * Rules that a stored order may break (imported data is loaded and flagged)
 * but that the form will not let you save. Defined once, used by both:
 * the import shows these as data-issue flags, the form shows them as errors.
 */
export function workOrderRuleIssues(order: {
  priority: unknown
  createdOn: string
  dueOn: string
}): RuleIssue[] {
  const issues: RuleIssue[] = []

  const priority = PrioritySchema.safeParse(order.priority)
  if (!priority.success) {
    issues.push({ field: 'priority', message: priority.error.issues[0].message })
  }

  // YYYY-MM-DD strings sort the same way as the dates they name.
  if (order.dueOn < order.createdOn) {
    issues.push({ field: 'dueOn', message: 'Due date cannot be before the created date' })
  }

  return issues
}

/** Fields a user can enter on the create/edit form. */
export const WorkOrderFormSchema = WorkOrderSchema.pick({
  customer: true,
  town: true,
  issue: true,
  priority: true,
  technicianId: true,
  status: true,
  createdOn: true,
  dueOn: true,
})
  .extend({ priority: PrioritySchema })
  .superRefine(
    (values, ctx) => {
      for (const issue of workOrderRuleIssues(values)) {
        // The priority field itself already reports a missing priority.
        if (issue.field === 'priority') continue
        ctx.addIssue({ code: 'custom', path: [issue.field], message: issue.message })
      }
    },
    {
      // Run as soon as both dates are readable, even while other fields still have errors,
      // so the user sees every problem at once.
      when: (payload) => bothDatesReadable(payload.value),
    },
  )

function bothDatesReadable(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false
  const { createdOn, dueOn } = value as Record<string, unknown>
  return (
    isoDate('Created date').safeParse(createdOn).success &&
    isoDate('Due date').safeParse(dueOn).success
  )
}
