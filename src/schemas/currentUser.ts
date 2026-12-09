import { z } from 'zod'
import { RoleSchema } from './enums'

/** Chosen with a role switcher. A view filter only, not security. */
export const CurrentUserSchema = z.object({
  role: RoleSchema,
  technicianId: z.string().min(1).nullable(),
})
