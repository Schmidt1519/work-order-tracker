import { z } from 'zod'
import { requiredText } from './primitives'

/** Built from the distinct CSV `assigned_to` names (there is no users table). */
export const TechnicianSchema = z.object({
  id: requiredText('Technician ID'),
  name: requiredText('Technician name'),
  active: z.boolean().default(true),
})
