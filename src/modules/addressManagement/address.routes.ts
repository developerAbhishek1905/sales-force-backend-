import { z } from 'zod'
import { prisma } from '../../config/prisma.js'
import { createCrudModule } from '../../core/createCrudModule.js'
import { equalsName, resolveParents } from '../../core/importHelpers.js'
import { optionalCode, optionalText, parentId, requiredText, statusSchema } from '../../core/schemas.js'

const status = statusSchema.optional()
// Matches the sidebar: Address Management > Country / State / District / City / Pincode
// Every table records who created a row (createdBy, from the signed-in user).

export const countryRouter = createCrudModule({
  delegate: prisma.country,
  entityName: 'Country',
  searchFields: ['name', 'code'],
  trackCreator: true,
  // Only `name` is mandatory; everything else is optional.
  schema: z.object({
    name: requiredText,
    code: optionalCode(3),
    phoneCode: optionalText,
    status,
  }),
})

export const stateRouter = createCrudModule({
  delegate: prisma.state,
  entityName: 'State',
  searchFields: ['name', 'gstCode'],
  filterKeys: ['countryId'],
  include: { country: true },
  trackCreator: true,
  // State name and country are mandatory; the GST code is optional.
  schema: z.object({
    name: requiredText,
    countryId: parentId('Country'),
    gstCode: z.string().trim().regex(/^(\d{2})?$/, 'GST code must be 2 digits (e.g. 03)').transform((v) => v || null).optional(),
    status,
  }),
  mapImportRow: resolveParents({ nameKey: 'countryName', idKey: 'countryId', label: 'Country', delegate: () => prisma.country, hint: 'Country' }),
})

export const districtRouter = createCrudModule({
  delegate: prisma.district,
  entityName: 'District',
  searchFields: ['name'],
  filterKeys: ['stateId'],
  include: { state: { include: { country: true } } },
  trackCreator: true,
  schema: z.object({ name: requiredText, stateId: parentId('State'), status }),
  mapImportRow: resolveParents({
    nameKey: 'stateName', idKey: 'stateId', label: 'State', delegate: () => prisma.state,
    scopeKey: 'countryName', scopeFilter: (country) => ({ country: { name: equalsName(country) } }), hint: 'Country',
  }),
})

export const cityRouter = createCrudModule({
  delegate: prisma.city,
  entityName: 'City',
  searchFields: ['name'],
  filterKeys: ['districtId'],
  include: { district: { include: { state: { include: { country: true } } } } },
  trackCreator: true,
  schema: z.object({ name: requiredText, districtId: parentId('District'), status }),
  mapImportRow: resolveParents({
    nameKey: 'districtName', idKey: 'districtId', label: 'District', delegate: () => prisma.district,
    scopeKey: 'stateName', scopeFilter: (state) => ({ state: { name: equalsName(state) } }), hint: 'State',
  }),
})

export const pincodeRouter = createCrudModule({
  delegate: prisma.pincode,
  entityName: 'Pincode',
  searchFields: ['pincode'],
  filterKeys: ['cityId'],
  include: { city: { include: { district: { include: { state: { include: { country: true } } } } } } },
  trackCreator: true,
  schema: z.object({ pincode: z.string().trim().regex(/^\d{6}$/, 'Pincode must be 6 digits'), cityId: parentId('City'), status }),
  mapImportRow: resolveParents({
    nameKey: 'cityName', idKey: 'cityId', label: 'City', delegate: () => prisma.city,
    scopeKey: 'districtName', scopeFilter: (district) => ({ district: { name: equalsName(district) } }), hint: 'District',
  }),
})
