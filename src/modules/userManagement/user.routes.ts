import { z } from 'zod'
import { prisma } from '../../config/prisma.js'
import { createCrudModule } from '../../core/createCrudModule.js'
import { nullableInt, nullableNumber, optionalDate, optionalNumber, optionalText, requiredText, statusSchema } from '../../core/schemas.js'
import { UserService } from './user.service.js'

const userSchema = z.object({
  // Account (required)
  firstName: requiredText,
  lastName: requiredText,
  email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address')),
  mobile: z.string().trim().regex(/^\+?\d{10,15}$/, 'Enter a valid mobile number (10-15 digits)'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  roles: z.array(z.string().trim().min(1)).optional(),

  // Employment (all optional)
  employeeCode: optionalText,
  employeeSuperCode: optionalText,
  designationCode: optionalText,
  department: optionalText,
  designation: optionalText,
  division: optionalText,
  zone: optionalText,
  travelPolicy: optionalText,
  level: optionalText,
  reportingToId: nullableInt,
  joiningDate: optionalDate,
  dateOfBirth: optionalDate,
  confirmationDate: optionalDate,
  leavingDate: optionalDate,

  // Leave balances
  elBalance: optionalNumber,
  clBalance: optionalNumber,
  slBalance: optionalNumber,
  compOffBalance: optionalNumber,

  // Field work
  baseLocation: optionalText,
  baseLatitude: nullableNumber,
  baseLongitude: nullableNumber,
  cityIds: z.array(z.coerce.number().int().positive()).optional(),

  // Access
  attendanceSummaryReport: z.boolean().optional(),
  tourPlan: z.boolean().optional(),
  status: statusSchema.optional(),
})

export const userRouter = createCrudModule({
  delegate: prisma.user,
  entityName: 'User',
  searchFields: ['firstName', 'lastName', 'email', 'mobile', 'employeeCode'],
  filterKeys: ['reportingToId'],
  include: {
    reportingTo: { select: { id: true, firstName: true, lastName: true } },
    cities: { select: { id: true, name: true } },
  },
  omit: { passwordHash: true }, // never send the password hash to clients
  schema: userSchema,
  createService: (repository, entityName) => new UserService(repository, entityName),
})
