import { z } from 'zod'
import { prisma } from '../../config/prisma.js'
import { createCrudModule } from '../../core/createCrudModule.js'
import { requiredText, statusSchema } from '../../core/schemas.js'

// Small lookup tables used by other modules.
const schema = z.object({ name: requiredText, status: statusSchema.optional() })

export const serviceCategoryRouter = createCrudModule({
  delegate: prisma.serviceCategory,
  entityName: 'Service category',
  searchFields: ['name'],
  schema,
  rules: { unique: [{ fields: ['name'], label: 'Service category' }] },
})
