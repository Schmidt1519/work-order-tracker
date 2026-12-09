import { zodResolver } from '@hookform/resolvers/zod'
import { useId } from 'react'
import { useForm } from 'react-hook-form'
import type { z } from 'zod'
import { PRIORITIES } from '../schemas/enums'
import { WorkOrderFormSchema } from '../schemas/workOrder'
import type { Status, Technician, WorkOrderFormValues } from '../lib/types'

type FormInput = z.input<typeof WorkOrderFormSchema>

type Props = {
  /** Starting values. A missing priority (imported blank) is left unselected. */
  defaults: Partial<FormInput>
  technicians: Technician[]
  /** Statuses the user may pick: the current one plus the moves src/lib/status.ts allows. */
  statusOptions: readonly Status[]
  /** The created date can be set when creating an order, not changed afterwards. */
  createdOnEditable: boolean
  submitLabel: string
  /** Save the values. Returns errors to show (e.g. a blocked status move), or none on success. */
  onSave: (values: WorkOrderFormValues) => string[]
  onCancel: () => void
}

/** Empty select -> null, so missing values are null, never "". */
const emptyToNull = (value: unknown) => (value === '' ? null : value)

export function WorkOrderForm({
  defaults,
  technicians,
  statusOptions,
  createdOnEditable,
  submitLabel,
  onSave,
  onCancel,
}: Props) {
  const idPrefix = useId()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormInput, unknown, WorkOrderFormValues>({
    resolver: zodResolver(WorkOrderFormSchema),
    defaultValues: defaults,
  })

  const submit = handleSubmit((values) => {
    const saveErrors = onSave(values)
    if (saveErrors.length > 0) setError('root', { message: saveErrors.join(' ') })
  })

  // Errors sit outside the <label>, so a field's accessible name stays e.g. "Customer".
  const errorId = (name: keyof FormInput) => `${idPrefix}-${name}-error`

  const fieldError = (name: keyof FormInput) => {
    const message = errors[name]?.message
    return message ? (
      <span className="field-error" id={errorId(name)} role="alert">
        {message}
      </span>
    ) : null
  }

  const describedBy = (name: keyof FormInput) => (errors[name] ? errorId(name) : undefined)

  return (
    <form className="work-order-form" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor={`${idPrefix}-customer`}>Customer</label>
        <input
          id={`${idPrefix}-customer`}
          {...register('customer')}
          aria-invalid={!!errors.customer}
          aria-describedby={describedBy('customer')}
        />
        {fieldError('customer')}
      </div>

      <div className="field">
        <label htmlFor={`${idPrefix}-town`}>Town</label>
        <input
          id={`${idPrefix}-town`}
          {...register('town')}
          aria-invalid={!!errors.town}
          aria-describedby={describedBy('town')}
        />
        {fieldError('town')}
      </div>

      <div className="field">
        <label htmlFor={`${idPrefix}-issue`}>Issue</label>
        <input
          id={`${idPrefix}-issue`}
          {...register('issue')}
          aria-invalid={!!errors.issue}
          aria-describedby={describedBy('issue')}
        />
        {fieldError('issue')}
      </div>

      <div className="field">
        <label htmlFor={`${idPrefix}-priority`}>Priority</label>
        <select
          id={`${idPrefix}-priority`}
          {...register('priority', { setValueAs: emptyToNull })}
          aria-invalid={!!errors.priority}
          aria-describedby={describedBy('priority')}
        >
          <option value="">Choose a priority</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        {fieldError('priority')}
      </div>

      <div className="field">
        <label htmlFor={`${idPrefix}-technicianId`}>Technician</label>
        <select
          id={`${idPrefix}-technicianId`}
          {...register('technicianId', { setValueAs: emptyToNull })}
        >
          <option value="">Unassigned</option>
          {technicians.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        {fieldError('technicianId')}
      </div>

      <div className="field">
        <label htmlFor={`${idPrefix}-status`}>Status</label>
        <select
          id={`${idPrefix}-status`}
          {...register('status')}
          aria-invalid={!!errors.status}
        >
          {statusOptions.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        {fieldError('status')}
      </div>

      <div className="field">
        <label htmlFor={`${idPrefix}-createdOn`}>Created</label>
        <input
          id={`${idPrefix}-createdOn`}
          type="date"
          readOnly={!createdOnEditable}
          {...register('createdOn')}
          aria-invalid={!!errors.createdOn}
          aria-describedby={describedBy('createdOn')}
        />
        {fieldError('createdOn')}
      </div>

      <div className="field">
        <label htmlFor={`${idPrefix}-dueOn`}>Due</label>
        <input
          id={`${idPrefix}-dueOn`}
          type="date"
          {...register('dueOn')}
          aria-invalid={!!errors.dueOn}
          aria-describedby={describedBy('dueOn')}
        />
        {fieldError('dueOn')}
      </div>

      {errors.root?.message && (
        <p className="form-error" role="alert">
          {errors.root.message}
        </p>
      )}

      <div className="form-buttons">
        <button type="submit" disabled={isSubmitting}>
          {submitLabel}
        </button>
        <button type="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}
