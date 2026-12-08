import { z } from 'zod'
import { prisma } from '../../config/prisma.js'
import { createCrudModule } from '../../core/createCrudModule.js'
import { equalsName, resolveParents } from '../../core/importHelpers.js'
import { nullableInt, optionalNumber, optionalText, parentId, requiredText, statusSchema } from '../../core/schemas.js'

const status = statusSchema.optional()
const live = { deletedAt: null } // parents are soft-deleted: ignore deleted ones when matching names
const enumOrBlank = <T extends [string, ...string[]]>(values: T) =>
  z.union([z.enum(values), z.literal('')]).transform((v) => v || null).optional()

// Every table here records who created / last changed a row, and soft-deletes (deletedAt).
const audited = { trackCreator: true, trackUpdater: true, softDelete: true } as const

export const categoryRouter = createCrudModule({
  ...audited,
  delegate: prisma.category,
  entityName: 'Category',
  searchFields: ['name', 'sapCode'],
  schema: z.object({ name: requiredText, ranking: nullableInt, image: optionalText, sapCode: optionalText, status }),
  rules: {
    unique: [{ fields: ['name'], label: 'A category with this name' }],
    inUseBy: [
      { delegate: prisma.subCategory, field: 'categoryId', label: 'sub categories', softDelete: true },
      { delegate: prisma.product, field: 'categoryId', label: 'products', softDelete: true },
    ],
  },
})

export const subCategoryRouter = createCrudModule({
  ...audited,
  delegate: prisma.subCategory,
  entityName: 'Sub category',
  searchFields: ['name', 'sapCode'],
  filterKeys: ['categoryId'],
  include: { category: { select: { id: true, name: true } }, serviceCategory: { select: { id: true, name: true } } },
  schema: z.object({
    name: requiredText, categoryId: parentId('Category'), serviceCategoryId: nullableInt,
    ranking: nullableInt, image: optionalText, sapCode: optionalText, status,
  }),
  rules: {
    unique: [{ fields: ['name', 'categoryId'], label: 'This sub category already exists in the category; it' }],
    inUseBy: [{ delegate: prisma.product, field: 'subCategoryId', label: 'products', softDelete: true }],
  },
  mapImportRow: resolveParents(
    { nameKey: 'categoryName', idKey: 'categoryId', label: 'Category', delegate: () => prisma.category, where: live, hint: 'Category' },
    { nameKey: 'serviceCategoryName', idKey: 'serviceCategoryId', label: 'Service category', delegate: () => prisma.serviceCategory, hint: 'Service Category' },
  ),
})

export const brandRouter = createCrudModule({
  ...audited,
  delegate: prisma.brand,
  entityName: 'Brand',
  searchFields: ['name'],
  schema: z.object({ name: requiredText, image: optionalText, status }),
  rules: {
    unique: [{ fields: ['name'], label: 'A brand with this name' }],
    inUseBy: [{ delegate: prisma.product, field: 'brandId', label: 'products', softDelete: true }],
  },
})

export const unitRouter = createCrudModule({
  ...audited,
  delegate: prisma.unit,
  entityName: 'Unit',
  searchFields: ['name', 'code'],
  schema: z.object({ name: requiredText, code: optionalText, status }),
  rules: {
    unique: [{ fields: ['name'], label: 'A unit with this name' }, { fields: ['code'], label: 'A unit with this code' }],
    inUseBy: [{ delegate: prisma.product, field: 'unitId', label: 'products', softDelete: true }],
  },
})

export const productRouter = createCrudModule({
  ...audited,
  delegate: prisma.product,
  entityName: 'Product',
  searchFields: ['name', 'productCode', 'displayName', 'sapCode', 'partNo', 'modelNo'],
  filterKeys: ['categoryId', 'subCategoryId', 'brandId', 'unitId', 'branchId'],
  include: {
    category: { select: { id: true, name: true } },
    subCategory: { select: { id: true, name: true } },
    brand: { select: { id: true, name: true } },
    unit: { select: { id: true, name: true } },
    branch: { select: { id: true, name: true } },
  },
  // Only the product name is mandatory.
  schema: z.object({
    name: requiredText,
    productCode: optionalText,
    ranking: nullableInt,
    newGroup: optionalText,
    subGroup: optionalText,
    expiryInterval: nullableInt,
    expiryIntervalPeriod: enumOrBlank(['DAYS', 'MONTHS', 'YEARS']),
    displayName: optionalText,
    description: optionalText,
    specification: optionalText,
    image: optionalText,
    hsnSac: enumOrBlank(['HSN', 'SAC']),
    hsnSacNo: optionalText,
    partNo: optionalText,
    productNo: optionalText,
    modelNo: optionalText,
    phase: optionalText,
    sucDel: optionalText,
    sapCode: optionalText,
    categoryId: nullableInt,
    subCategoryId: nullableInt,
    brandId: nullableInt,
    unitId: nullableInt,
    branchId: nullableInt,
    status,
  }),
  rules: { unique: [{ fields: ['productCode'], label: 'A product with this code' }] },
  // Excel names the related records; the sub category is looked up inside the given category.
  mapImportRow: resolveParents(
    {
      nameKey: 'subCategoryName', idKey: 'subCategoryId', label: 'Sub category', delegate: () => prisma.subCategory, where: live,
      scopeKey: 'categoryName', scopeFilter: (category) => ({ category: { name: equalsName(category) } }), keepScope: true, hint: 'Category',
    },
    { nameKey: 'categoryName', idKey: 'categoryId', label: 'Category', delegate: () => prisma.category, where: live, hint: 'Category' },
    { nameKey: 'brandName', idKey: 'brandId', label: 'Brand', delegate: () => prisma.brand, where: live, hint: 'Brand' },
    { nameKey: 'unitName', idKey: 'unitId', label: 'Unit', delegate: () => prisma.unit, where: live, hint: 'Unit' },
    { nameKey: 'branchName', idKey: 'branchId', label: 'Branch', delegate: () => prisma.branch, hint: 'Branch' },
  ),
})

// ---- Stock (hard delete, no status) ----

const branchByName = resolveParents({ nameKey: 'branchName', idKey: 'branchId', label: 'Branch', delegate: () => prisma.branch, hint: 'Branch' })

export const sapStockRouter = createCrudModule({
  trackCreator: false,
  delegate: prisma.sapStock,
  entityName: 'SAP stock',
  searchFields: ['productSapCode', 'productDescription', 'productCategoryName', 'warehouseCode', 'warehouseName'],
  schema: z.object({
    productSapCode: requiredText,
    productDescription: optionalText,
    productCategorySapCode: optionalText,
    productCategoryName: optionalText,
    warehouseCode: optionalText,
    warehouseName: optionalText,
    instockQty: optionalNumber,
    value: optionalNumber,
    itmRemarks: optionalText,
  }),
})

export const openingStockRouter = createCrudModule({
  delegate: prisma.openingStock,
  entityName: 'Opening stock',
  searchFields: ['itemCode', 'itemDescription', 'itemGroup', 'warehouseName'],
  filterKeys: ['branchId'],
  include: { branch: { select: { id: true, name: true } } },
  schema: z.object({
    itemCode: requiredText,
    itemDescription: optionalText,
    itemGroup: optionalText,
    warehouseName: optionalText,
    branchId: nullableInt,
    openingStock: optionalNumber,
    openOrderQty: optionalNumber,
  }),
  mapImportRow: branchByName,
})

export const branchOpeningQuantityRouter = createCrudModule({
  delegate: prisma.branchOpeningQuantity,
  entityName: 'Branch opening quantity',
  searchFields: ['itemCode', 'itemDescription', 'itemGroup', 'qtyMonth'],
  filterKeys: ['branchId'],
  include: { branch: { select: { id: true, name: true } } },
  schema: z.object({
    itemCode: requiredText,
    itemDescription: optionalText,
    itemGroup: optionalText,
    branchId: parentId('Branch'),
    qtyMonth: z.string().trim().regex(/^(\d{4}-(0[1-9]|1[0-2]))?$/, 'Month must look like 2026-11').transform((v) => v || null).optional(),
    openOrderQty: optionalNumber,
  }),
  mapImportRow: branchByName,
})

export const warehouseRouter = createCrudModule({
  delegate: prisma.warehouse,
  entityName: 'Warehouse',
  searchFields: ['warehouseCode', 'warehouseName'],
  schema: z.object({ warehouseCode: requiredText, warehouseName: requiredText }),
  rules: { unique: [{ fields: ['warehouseCode'], label: 'A warehouse with this code' }] },
})
