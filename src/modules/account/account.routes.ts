import { z } from 'zod'
import { prisma } from '../../config/prisma.js'
import { BaseService, type ServiceRules } from '../../core/BaseService.js'
import type { BaseRepository } from '../../core/BaseRepository.js'
import { createCrudModule } from '../../core/createCrudModule.js'
import { documentService } from '../../core/DocumentService.js'
import { withTotals } from '../../core/documentTotals.js'
import { resolveParents, withEmployee } from '../../core/importHelpers.js'
import { nullableInt, optionalDate, optionalText, parentId, requiredText, statusSchema } from '../../core/schemas.js'

const status = statusSchema.optional()
const nullableNumber = z.union([z.number(), z.string(), z.null()]).transform((v) => (v === '' || v === null ? null : Number(v)))
  .refine((n) => n === null || Number.isFinite(n), 'Must be a number').optional()
const number = z.union([z.number(), z.string()]).transform((v) => (v === '' ? 0 : Number(v)))
  .refine((n) => Number.isFinite(n), 'Must be a number').optional()
const date = (label: string) => z.string().trim().min(1, `${label} is required`).pipe(z.coerce.date({ error: 'Enter a valid date' }))
const approval = z.enum(['PENDING', 'APPROVED', 'REJECTED'])
const userInclude = { select: { id: true, firstName: true, lastName: true, employeeCode: true } }
const findEmployee = withEmployee((where) => prisma.user.findFirst({ where, select: { id: true } }))

// ---- Payment terms ----

export const paymentTermRouter = createCrudModule({
  delegate: prisma.paymentTerm,
  entityName: 'Payment term',
  searchFields: ['name'],
  schema: z.object({ name: requiredText, numberOfDays: z.coerce.number().int().min(0, 'Days cannot be negative') }),
  rules: {
    unique: [{ fields: ['name'], label: 'A payment term with this name' }],
    inUseBy: [
      { delegate: prisma.estimate, field: 'paymentTermId', label: 'estimates' },
      { delegate: prisma.invoice, field: 'paymentTermId', label: 'invoices' },
    ],
  },
})

// ---- Expense type + the three lists it picks from (Class, Allowance Type, Payroll) ----

const simpleList = (delegate: any, entityName: string, usedBy: { delegate: any; field: string }) =>
  createCrudModule({
    delegate,
    entityName,
    searchFields: ['name'],
    schema: z.object({ name: requiredText, status }),
    rules: {
      unique: [{ fields: ['name'], label: `A ${entityName.toLowerCase()} with this name` }],
      inUseBy: [{ ...usedBy, label: 'expense types' }],
    },
  })

export const expenseClassRouter = simpleList(prisma.expenseClass, 'Class', { delegate: prisma.expenseType, field: 'classId' })
export const allowanceTypeRouter = simpleList(prisma.allowanceType, 'Allowance type', { delegate: prisma.expenseType, field: 'allowanceTypeId' })
export const payrollRouter = simpleList(prisma.payroll, 'Payroll', { delegate: prisma.expenseType, field: 'payrollId' })

export const expenseTypeRouter = createCrudModule({
  delegate: prisma.expenseType,
  entityName: 'Expense type',
  searchFields: ['name'],
  include: {
    expenseClass: { select: { id: true, name: true } },
    allowanceType: { select: { id: true, name: true } },
    payroll: { select: { id: true, name: true } },
  },
  schema: z.object({ name: requiredText, rate: nullableNumber, isDaily: z.boolean().optional(), classId: nullableInt, allowanceTypeId: nullableInt, payrollId: nullableInt, status }),
  rules: {
    unique: [{ fields: ['name'], label: 'An expense type with this name' }],
    inUseBy: [{ delegate: prisma.expense, field: 'expenseTypeId', label: 'expenses' }],
  },
  mapImportRow: resolveParents(
    { nameKey: 'className', idKey: 'classId', label: 'Class', delegate: () => prisma.expenseClass, hint: 'Class' },
    { nameKey: 'allowanceTypeName', idKey: 'allowanceTypeId', label: 'Allowance type', delegate: () => prisma.allowanceType, hint: 'Allowance Type' },
    { nameKey: 'payrollName', idKey: 'payrollId', label: 'Payroll', delegate: () => prisma.payroll, hint: 'Payroll' },
  ),
})

// ---- Expenses (every approval change is written to the expense log) ----

class ExpenseService extends BaseService {
  constructor(repository: BaseRepository, entityName: string, rules?: ServiceRules) { super(repository, entityName, rules) }

  private withKm(data: Record<string, any>) {
    const { startKm, stopKm, rate } = data
    if (typeof startKm !== 'number' || typeof stopKm !== 'number') return data
    const totalKm = Math.max(0, Math.round((stopKm - startKm) * 100) / 100)
    // Daily expenses: the claim is worked out from the distance and the rate
    return typeof rate === 'number' ? { ...data, totalKm, claimAmount: Math.round(totalKm * rate * 100) / 100 } : { ...data, totalKm }
  }

  async create(data: Record<string, any>) {
    const record: any = await super.create(this.withKm(data))
    await prisma.expenseLog.create({ data: { expenseId: record.id, statusType: 'Submitted', createdBy: data.createdBy } })
    return record
  }

  async update(id: number, data: Record<string, any>) {
    const before: any = await this.getById(id)
    const record = await super.update(id, this.withKm(data))
    const title = (v: string) => v[0] + v.slice(1).toLowerCase()
    const changes = [
      ['checkerStatus', 'Checker'],
      ['accountantStatus', 'Accountant'],
    ].filter(([key]) => data[key] && data[key] !== before[key])
    for (const [key, who] of changes) {
      await prisma.expenseLog.create({ data: { expenseId: id, statusType: `${who} ${title(data[key])}`, createdBy: data.updatedBy } })
    }
    return record
  }
}

export const expenseRouter = createCrudModule({
  trackCreator: true,
  trackUpdater: true,
  delegate: prisma.expense,
  entityName: 'Expense',
  searchFields: ['note', 'reason'],
  filterKeys: ['userId', 'expenseTypeId', 'checkerStatus', 'accountantStatus', 'cityId'],
  include: {
    expenseType: { select: { id: true, name: true, isDaily: true, rate: true } },
    user: userInclude,
    approveRejectBy: userInclude,
    city: { select: { id: true, name: true } },
  },
  schema: z.object({
    expenseTypeId: parentId('Expense type'),
    userId: parentId('Employee'),
    date: date('Date'),
    rate: nullableNumber,
    claimAmount: number,
    startKm: nullableNumber,
    stopKm: nullableNumber,
    note: optionalText,
    checkerStatus: approval.optional(),
    accountantStatus: approval.optional(),
    approveAmount: nullableNumber,
    reason: optionalText,
    attachments: z.array(z.string().trim().min(1)).max(10, 'Up to 10 files').optional(),
    approveRejectById: nullableInt,
    cityId: nullableInt,
  }),
  createService: (repository, entityName, rules) => new ExpenseService(repository, entityName, rules),
  mapImportRow: async (row) => resolveParents({
    nameKey: 'expenseTypeName', idKey: 'expenseTypeId', label: 'Expense type', delegate: () => prisma.expenseType, hint: 'Expense Type',
  })(await findEmployee(row)),
})

export const expenseLogRouter = createCrudModule({
  delegate: prisma.expenseLog,
  entityName: 'Expense log',
  searchFields: ['statusType', 'createdBy'],
  filterKeys: ['expenseId'],
  include: { expense: { select: { id: true, date: true, claimAmount: true, user: userInclude, expenseType: { select: { name: true } } } } },
  schema: z.object({ expenseId: parentId('Expense'), statusType: requiredText }),
})

// ---- Estimates & invoices (header + line items, amounts worked out here) ----

const line = z.object({
  productId: nullableInt,
  productDec: optionalText,
  hsnSac: optionalText,
  hsnSacType: z.union([z.enum(['HSN', 'SAC']), z.literal('')]).transform((v) => v || null).optional(),
  quantity: number,
  mrp: number,
  tax: number,
})

const documentFields = {
  customerId: parentId('Customer'),
  placeOfSupply: optionalText,
  orderNo: optionalText,
  paymentTermId: nullableInt,
  dueDate: optionalDate,
  userId: nullableInt,
  discountType: z.enum(['PERCENT', 'AMOUNT']).optional(),
  discount: number,
  tds: number,
  adjustment: number,
  customerNotes: optionalText,
  termsConditions: optionalText,
  details: z.array(line).min(1, 'Add at least one item'),
}
const documentInclude = {
  customer: { select: { id: true, name: true } },
  paymentTerm: { select: { id: true, name: true } },
  user: userInclude,
  details: { include: { product: { select: { id: true, name: true } } }, orderBy: { id: 'asc' } },
}
const documentBase = { trackCreator: true, trackUpdater: true, filterKeys: ['customerId', 'status'] }

export const estimateRouter = createCrudModule({
  ...documentBase,
  delegate: prisma.estimate,
  entityName: 'Estimate',
  searchFields: ['estimateNo', 'orderNo', 'placeOfSupply'],
  include: { ...documentInclude, invoice: { select: { id: true, invoiceNo: true } } },
  schema: z.object({
    ...documentFields,
    estimateNo: optionalText,
    estimateDate: date('Estimate date'),
    status: z.enum(['DRAFT', 'SENT', 'ACCEPTED', 'DECLINED', 'INVOICED']).optional(),
    invoiceId: nullableInt,
  }),
  rules: { unique: [{ fields: ['estimateNo'], label: 'An estimate with this number' }] },
  createService: documentService({ childKey: 'details', prepare: withTotals, numbering: { field: 'estimateNo', prefix: 'EST-' } }),
})

export const invoiceRouter = createCrudModule({
  ...documentBase,
  delegate: prisma.invoice,
  entityName: 'Invoice',
  searchFields: ['invoiceNo', 'orderNo', 'placeOfSupply'],
  include: documentInclude,
  schema: z.object({
    ...documentFields,
    invoiceNo: optionalText,
    invoiceDate: date('Invoice date'),
    paidAmount: number,
    status: z.enum(['DRAFT', 'SENT', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'CANCELLED']).optional(),
  }),
  rules: {
    unique: [{ fields: ['invoiceNo'], label: 'An invoice with this number' }],
    inUseBy: [{ delegate: prisma.estimate, field: 'invoiceId', label: 'estimates' }],
  },
  createService: documentService({ childKey: 'details', prepare: withTotals, numbering: { field: 'invoiceNo', prefix: 'INV-' } }),
})

// ---- Invoice settings (company details + the labels printed on invoices) ----

export const invoiceSettingRouter = createCrudModule({
  delegate: prisma.invoiceSetting,
  entityName: 'Invoice setting',
  searchFields: ['companyName', 'gstNumber', 'panNumber'],
  include: { labels: { orderBy: { id: 'asc' } } },
  schema: z.object({
    companyName: requiredText,
    invoiceLogo: optionalText,
    invoiceEsign: optionalText,
    gstNumber: optionalText,
    panNumber: optionalText,
    labels: z.array(z.object({ name: requiredText, pageHeading: optionalText, page: optionalText })).optional(),
  }),
  createService: documentService({ childKey: 'labels' }),
})

// ---- Payments (+ the invoices each one settles) ----

export const paymentRouter = createCrudModule({
  softDelete: true,
  delegate: prisma.payment,
  entityName: 'Payment',
  searchFields: ['customerName', 'referenceNo', 'bankName', 'description'],
  filterKeys: ['customerId', 'userId', 'paymentStatus'],
  include: { user: userInclude, customer: { select: { id: true, name: true } }, details: { orderBy: { id: 'asc' } } },
  schema: z.object({
    userId: nullableInt,
    customerId: nullableInt,
    customerName: optionalText,
    paymentDate: date('Payment date'),
    paymentMode: optionalText,
    paymentType: optionalText,
    bankName: optionalText,
    referenceNo: optionalText,
    amount: number,
    response: optionalText,
    description: optionalText,
    filePath: optionalText,
    paymentStatus: z.enum(['PENDING', 'CLEARED', 'BOUNCED', 'CANCELLED']).optional(),
    status,
    details: z.array(z.object({ salesId: nullableInt, invoiceNo: optionalText, amount: number })).optional(),
  }),
  createService: documentService({ childKey: 'details' }),
})
