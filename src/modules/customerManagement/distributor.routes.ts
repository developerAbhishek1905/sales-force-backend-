import { z } from 'zod'
import { prisma } from '../../config/prisma.js'
import { createCrudModule } from '../../core/createCrudModule.js'
import { nullableInt, nullableNumber, optionalDate, optionalText, requiredText, statusSchema } from '../../core/schemas.js'

const text = optionalText
const mobile = z.string().trim().regex(/^(\d{10})?$/, 'Enter a 10-digit mobile number').transform((v) => v || null).optional()
const email = z.string().trim().email('Enter a valid email').or(z.literal('')).transform((v) => v || null).optional()
const gst = z.string().trim().toUpperCase().regex(/^([0-9A-Z]{15})?$/, 'GST number must be 15 characters').transform((v) => v || null).optional()
const pan = z.string().trim().toUpperCase().regex(/^([A-Z]{5}[0-9]{4}[A-Z])?$/, 'PAN must look like ABCDE1234F').transform((v) => v || null).optional()
const files = z.array(z.string()).max(5, 'Up to 5 files').optional()

export const distributorRouter = createCrudModule({
  trackCreator: true,
  trackUpdater: true,
  softDelete: true,
  delegate: prisma.distributor,
  entityName: 'Distributor',
  searchFields: ['legalName', 'tradeName', 'code', 'contactPerson', 'primaryMobile', 'gstNumber'],
  filterKeys: ['branchId', 'stateId', 'cityId', 'salesExecutiveId', 'supervisorId'],
  textFilterKeys: ['category', 'businessStatus'],
  include: {
    country: { select: { name: true } }, state: { select: { name: true } }, district: { select: { name: true } },
    city: { select: { name: true } }, pincode: { select: { pincode: true } }, branch: { select: { name: true } },
    salesExecutive: { select: { firstName: true, lastName: true } }, supervisor: { select: { firstName: true, lastName: true } },
  },
  schema: z.object({
    legalName: requiredText, tradeName: text, code: requiredText, plant: text, category: requiredText, businessStatus: requiredText,
    businessStartDate: optionalDate, shopImage: text, profileImage: text,
    contactPerson: requiredText, contactDesignation: text, primaryMobile: mobile, alternateMobile: mobile, primaryEmail: email, secondaryEmail: email,
    addressLine1: requiredText, countryId: nullableInt, stateId: nullableInt, districtId: nullableInt, cityId: nullableInt, pincodeId: nullableInt, shippingAddress: text,
    branchId: nullableInt, area: text, beat: text, marketClassification: text, competitorBrands: text,
    gstNumber: gst, panNumber: pan, registrationType: text, documents: files, mou: text,
    bankName: text, accountHolderName: text, accountNumber: text, ifscCode: text, bankBranchName: text,
    creditLimit: nullableNumber, creditDays: nullableInt.refine((n) => n == null || (n >= 0 && n <= 3650), 'Credit days must be between 0 and 3650'), avgMonthlyPurchase: nullableNumber, outstandingBalance: nullableNumber,
    paymentMethod: text, cancelledCheque: text,
    monthlySalesVolume: text, productCategories: text, secondarySalesReport: text, salesHistory: text,
    salesExecutiveId: nullableInt, supervisorId: nullableInt, customerSegment: text,
    weeklyTaiAlert: text, targetVsAchievement: text, schemesUpdates: text, newLaunchUpdate: text, paymentAlert: text, pendingOrderList: text, inventoryStatus: text,
    turnover: text, staffStrength: text, vehicleCapacity: text, areaCoverage: text, otherBrands: text, warehouseSize: text,
    status: statusSchema.optional(),
  }),
  rules: {
    unique: [{ fields: ['code'], label: 'A distributor with this code' }],
    inUseBy: [{ delegate: prisma.outlet, field: 'distributorId', label: 'retailers / outlets', softDelete: true }],
  },
})
