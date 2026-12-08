import { z } from 'zod'
import { prisma } from '../../config/prisma.js'
import { createCrudModule } from '../../core/createCrudModule.js'
import { resolveParents, withEmployee } from '../../core/importHelpers.js'
import { nullableInt, optionalDate, optionalText, parentId, requiredText, statusSchema } from '../../core/schemas.js'

const status = statusSchema.optional()
const findEmployee = withEmployee((where) => prisma.user.findFirst({ where, select: { id: true } }))
const live = { deletedAt: null }
const audited = { trackCreator: true, trackUpdater: true, softDelete: true } as const
const nameOnly = z.object({ name: requiredText, status })
const nullableNumber = z.union([z.number(), z.string(), z.null()]).transform((v) => (v === '' || v === null ? null : Number(v)))
  .refine((n) => n === null || Number.isFinite(n), 'Must be a number').optional()

export const departmentRouter = createCrudModule({
  ...audited,
  delegate: prisma.department,
  entityName: 'Department',
  searchFields: ['name'],
  schema: nameOnly,
  rules: { unique: [{ fields: ['name'], label: 'A department with this name' }] },
})

export const designationRouter = createCrudModule({
  ...audited,
  delegate: prisma.designation,
  entityName: 'Designation',
  searchFields: ['name'],
  schema: nameOnly,
  rules: { unique: [{ fields: ['name'], label: 'A designation with this name' }] },
})

export const divisionRouter = createCrudModule({
  ...audited,
  delegate: prisma.division,
  entityName: 'Division',
  searchFields: ['name'],
  schema: nameOnly,
  rules: {
    unique: [{ fields: ['name'], label: 'A division with this name' }],
    inUseBy: [{ delegate: prisma.resignation, field: 'divisionId', label: 'resignations' }],
  },
})

export const branchRouter = createCrudModule({
  ...audited,
  delegate: prisma.branch,
  entityName: 'Branch',
  searchFields: ['name', 'code'],
  filterKeys: ['warehouseId'],
  include: { warehouse: { select: { id: true, warehouseCode: true, warehouseName: true } } },
  schema: z.object({ name: requiredText, code: optionalText, warehouseId: nullableInt, status }),
  rules: {
    unique: [{ fields: ['name'], label: 'A branch with this name' }, { fields: ['code'], label: 'A branch with this code' }],
    inUseBy: [
      { delegate: prisma.product, field: 'branchId', label: 'products', softDelete: true },
      { delegate: prisma.openingStock, field: 'branchId', label: 'opening stocks' },
      { delegate: prisma.branchOpeningQuantity, field: 'branchId', label: 'branch opening quantities' },
      { delegate: prisma.resignation, field: 'branchId', label: 'resignations' },
    ],
  },
  mapImportRow: resolveParents({
    nameKey: 'warehouseName', idKey: 'warehouseId', label: 'Warehouse', delegate: () => prisma.warehouse, hint: 'Warehouse',
  }),
})

// ---- Appraisal (hard delete, no status) ----

const userInclude = { select: { id: true, firstName: true, lastName: true, employeeCode: true } }

export const appraisalRouter = createCrudModule({
  delegate: prisma.appraisal,
  entityName: 'Appraisal',
  searchFields: ['appraisalType', 'appraisalSession', 'grade', 'kra', 'remark'],
  filterKeys: ['userId', 'year'],
  include: { user: userInclude, ratingBy: userInclude },
  schema: z.object({
    userId: parentId('Employee'),
    weightageId: nullableInt,
    year: nullableInt,
    target: nullableNumber,
    achievement: nullableNumber,
    actual: nullableNumber,
    rating: nullableNumber,
    ratingById: nullableInt,
    appraisalType: optionalText,
    appraisalSession: optionalText,
    remark: optionalText,
    grade: optionalText,
    kra: optionalText,
  }),
  mapImportRow: findEmployee,
})

// ---- Resignation (hard delete, no status) ----

export const resignationRouter = createCrudModule({
  delegate: prisma.resignation,
  entityName: 'Resignation',
  searchFields: ['employeeCode', 'reason', 'personalEmail', 'personalMobile'],
  filterKeys: ['userId', 'divisionId', 'branchId'],
  include: { user: userInclude, division: { select: { id: true, name: true } }, branch: { select: { id: true, name: true } } },
  schema: z.object({
    submitDate: z.string().trim().min(1, 'Submit date is required').pipe(z.coerce.date({ error: 'Enter a valid date' })),
    userId: parentId('Employee'),
    divisionId: nullableInt,
    branchId: nullableInt,
    employeeCode: optionalText,
    notice: optionalText,
    dateOfJoining: optionalDate,
    lastWorkingDate: optionalDate,
    cugSimNo: optionalText,
    reason: optionalText,
    personalEmail: optionalText,
    personalMobile: optionalText,
    address: optionalText,
  }),
  // Excel names the employee (code or full name), division and branch.
  mapImportRow: async (row) =>
    resolveParents(
      { nameKey: 'divisionName', idKey: 'divisionId', label: 'Division', delegate: () => prisma.division, where: live, hint: 'Division' },
      { nameKey: 'branchName', idKey: 'branchId', label: 'Branch', delegate: () => prisma.branch, where: live, hint: 'Branch' },
    )(await findEmployee(row)),
})

// ---- Leaves ----

const leaveStatus = z.enum(['PENDING', 'APPROVED', 'REJECTED'])

export const leaveRouter = createCrudModule({
  trackCreator: true,
  delegate: prisma.leave,
  entityName: 'Leave',
  searchFields: ['type', 'balType', 'reason'],
  filterKeys: ['userId', 'leaveStatus'],
  include: { user: userInclude },
  schema: z.object({
    userId: parentId('Employee'),
    fromDate: z.string().trim().min(1, 'From date is required').pipe(z.coerce.date({ error: 'Enter a valid date' })),
    toDate: z.string().trim().min(1, 'To date is required').pipe(z.coerce.date({ error: 'Enter a valid date' })),
    type: optionalText,
    balType: optionalText,
    reason: optionalText,
    leaveStatus: leaveStatus.optional(),
    status,
  }),
  mapImportRow: findEmployee,
})

// ---- Holidays ----

export const holidayRouter = createCrudModule({
  ...audited,
  delegate: prisma.holiday,
  entityName: 'Holiday',
  searchFields: ['name'],
  filterKeys: ['branchId'],
  include: { branch: { select: { id: true, name: true } } },
  schema: z.object({
    name: requiredText,
    holidayDate: z.string().trim().min(1, 'Holiday date is required').pipe(z.coerce.date({ error: 'Enter a valid date' })),
    branchId: nullableInt,
    status,
  }),
  rules: { unique: [{ fields: ['name', 'holidayDate', 'branchId'], label: 'This holiday already exists; it' }] },
  mapImportRow: resolveParents({ nameKey: 'branchName', idKey: 'branchId', label: 'Branch', delegate: () => prisma.branch, where: live, hint: 'Branch' }),
})

// ---- Attendance (used by the Details and Summary reports) ----

export const attendanceRouter = createCrudModule({
  softDelete: true,
  delegate: prisma.attendance,
  entityName: 'Attendance',
  searchFields: ['punchinAddress', 'punchoutAddress', 'workingType', 'attendanceStatus', 'remarkStatus', 'flag'],
  filterKeys: ['userId', 'attendanceStatus', 'workingType'],
  include: { user: userInclude, approveRejectBy: userInclude },
  schema: z.object({
    userId: parentId('Employee'),
    punchinDate: z.string().trim().min(1, 'Punch-in date is required').pipe(z.coerce.date({ error: 'Enter a valid date' })),
    punchinTime: optionalText,
    punchinLatitude: nullableNumber,
    punchinLongitude: nullableNumber,
    punchinAddress: optionalText,
    punchinImage: optionalText,
    punchinSummary: optionalText,
    punchinFrom: optionalText,
    punchoutDate: optionalDate,
    punchoutTime: optionalText,
    punchoutLatitude: nullableNumber,
    punchoutLongitude: nullableNumber,
    punchoutAddress: optionalText,
    punchoutImage: optionalText,
    punchoutSummary: optionalText,
    beatId: nullableInt,
    workedTime: optionalText,
    approveRejectById: nullableInt,
    flag: optionalText,
    workingType: optionalText,
    attendanceStatus: optionalText,
    remarkStatus: optionalText,
    status,
  }),
  mapImportRow: findEmployee,
})
