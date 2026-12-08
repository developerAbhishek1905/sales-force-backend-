import { z } from 'zod'
import { prisma } from '../../config/prisma.js'
import { createCrudModule } from '../../core/createCrudModule.js'
import { requiredText, statusSchema } from '../../core/schemas.js'

// Minimal for now (name + status); the Customers module will add the rest of the customer details.
export const customerRouter = createCrudModule({
  trackCreator: true,
  trackUpdater: true,
  softDelete: true,
  delegate: prisma.customer,
  entityName: 'Customer',
  searchFields: ['name'],
  schema: z.object({ name: requiredText, status: statusSchema.optional() }),
  rules: {
    unique: [{ fields: ['name'], label: 'A customer with this name' }],
    inUseBy: [
      { delegate: prisma.estimate, field: 'customerId', label: 'estimates' },
      { delegate: prisma.invoice, field: 'customerId', label: 'invoices' },
    ],
  },
})
