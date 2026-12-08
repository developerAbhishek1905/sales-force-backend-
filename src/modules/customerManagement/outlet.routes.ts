import { z } from 'zod'
import { prisma } from '../../config/prisma.js'
import { createCrudModule } from '../../core/createCrudModule.js'
import { documentService } from '../../core/DocumentService.js'
import { nullableInt, optionalText, parentId, requiredText, statusSchema } from '../../core/schemas.js'

const mobile = z.string().trim().regex(/^\d{10}$/, 'Enter a 10-digit mobile number')
const optionalMobile = z.string().trim().regex(/^(\d{10})?$/, 'Enter a 10-digit number').transform((v) => v || null).optional()
const gps = z.string().trim().regex(/^(-?\d{1,3}(\.\d+)?\s*,\s*-?\d{1,3}(\.\d+)?)?$/, 'Use latitude,longitude, e.g. 17.385044,78.486671').transform((v) => v || null).optional()
const TYPES = ['RETAILER', 'WORKSHOP', 'GARAGE', 'MECHANIC'] as const
const OPPORTUNITY = ['HOT', 'WARM', 'COLD'] as const

// Retailer, Workshop, Garage and Mechanic: same details, told apart by `type` (the page sends it).
export const outletRouter = createCrudModule({
  trackCreator: true,
  trackUpdater: true,
  softDelete: true,
  delegate: prisma.outlet,
  entityName: 'Record',
  searchFields: ['ownerName', 'shopName', 'mobile', 'beat', 'areaName'],
  filterKeys: ['distributorId', 'stateId', 'cityId'],
  textFilterKeys: ['type', 'subType', 'saathiStatus', 'opportunityStatus', 'beat'],
  include: {
    distributor: { select: { legalName: true } },
    country: { select: { name: true } }, state: { select: { name: true } }, district: { select: { name: true } },
    city: { select: { name: true } }, pincode: { select: { pincode: true } },
    assignees: { select: { userId: true, user: { select: { firstName: true, lastName: true, employeeCode: true } } } },
  },
  schema: z.object({
    type: z.enum(TYPES),
    subType: requiredText,
    distributorId: nullableInt, // Retailers pick their distributor (the form requires it there)
    ownerName: requiredText,
    shopName: requiredText,
    mobile,
    alternateMobile: optionalMobile,
    vehicleSegments: z.array(z.string()).optional(),
    assignees: z.array(z.object({ userId: parentId('User') })).min(1, 'Assign at least one user'),
    ownerPhoto: optionalText,
    shopPhoto: optionalText,
    addressLine: requiredText,
    countryId: parentId('Country'),
    stateId: parentId('State'),
    districtId: parentId('District'),
    cityId: parentId('City'),
    pincodeId: parentId('Pincode'),
    areaName: optionalText,
    saathiStatus: requiredText,
    opportunityStatus: z.enum(OPPORTUNITY),
    beat: requiredText,
    gpsLocation: gps,
    status: statusSchema.optional(),
  }),
  rules: { unique: [{ fields: ['mobile'], label: 'A record with this mobile number' }] },
  createService: documentService({ childKey: 'assignees' }),
})
