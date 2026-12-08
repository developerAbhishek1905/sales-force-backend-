import { Router, type Request } from 'express'
import { prisma } from '../config/prisma.js'
import { cityRouter, countryRouter, districtRouter, pincodeRouter, stateRouter } from '../modules/addressManagement/address.routes.js'
import { serviceCategoryRouter } from '../modules/masters/master.routes.js'
import {
  branchOpeningQuantityRouter, brandRouter, categoryRouter, openingStockRouter, productRouter,
  sapStockRouter, subCategoryRouter, unitRouter, warehouseRouter,
} from '../modules/productManagement/product.routes.js'
import {
  appraisalRouter, attendanceRouter, branchRouter, departmentRouter, designationRouter, divisionRouter, holidayRouter, leaveRouter, resignationRouter,
} from '../modules/hrManagement/hr.routes.js'
import { permissionRouter, roleRouter } from '../modules/settings/settings.routes.js'
import {
  allowanceTypeRouter, estimateRouter, expenseClassRouter, expenseLogRouter, expenseRouter, expenseTypeRouter, invoiceRouter, invoiceSettingRouter, paymentRouter, paymentTermRouter, payrollRouter,
} from '../modules/account/account.routes.js'
import { outletRouter } from '../modules/customerManagement/outlet.routes.js'
import { distributorRouter } from '../modules/customerManagement/distributor.routes.js'
import { customerRouter } from '../modules/customers/customer.routes.js'
import { uploadRouter } from '../modules/uploads/upload.routes.js'
import { forbidSuperAdminGrant, requirePermission } from '../modules/auth/access.middleware.js'
import { authenticate } from '../modules/auth/auth.middleware.js'
import { authRouter } from '../modules/auth/auth.routes.js'
import { userRouter } from '../modules/userManagement/user.routes.js'

export const apiRouter = Router()

apiRouter.get('/health', async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`
  res.json({ status: 'ok', database: 'up' })
})

// Public: health check + login. Everything below needs a valid token.
apiRouter.use('/auth', authRouter)
apiRouter.use(authenticate)

// Retailer / Workshop / Garage / Mechanic share one API; the record's type says which page's permission applies.
const OUTLET_PAGES: Record<string, string> = {
  RETAILER: '/customer-management/retailer', WORKSHOP: '/customer-management/workshop',
  GARAGE: '/customer-management/garage', MECHANIC: '/customer-management/mechanic',
}
const outletPage = async (req: Request) => {
  if (req.method === 'POST' && req.path === '/') return OUTLET_PAGES[String(req.body?.type)] ?? null
  const id = Number(req.path.match(/^\/(\d+)/)?.[1])
  const outlet = Number.isInteger(id) ? await prisma.outlet.findUnique({ where: { id }, select: { type: true } }) : null
  return outlet ? OUTLET_PAGES[outlet.type] ?? null : null
}

// Mounted by sidebar module name: /api/<module-slug>/<sub-module>
apiRouter.use('/address-management/countries', requirePermission('/address-management/country'), countryRouter)
apiRouter.use('/address-management/states', requirePermission('/address-management/state'), stateRouter)
apiRouter.use('/address-management/districts', requirePermission('/address-management/district'), districtRouter)
apiRouter.use('/address-management/cities', requirePermission('/address-management/city'), cityRouter)
apiRouter.use('/address-management/pincodes', requirePermission('/address-management/pincode'), pincodeRouter)

apiRouter.use('/user-management/users', forbidSuperAdminGrant, requirePermission('/user-management/user-details'), userRouter)

apiRouter.use('/product-management/categories', requirePermission('/product-management/categories'), categoryRouter)
apiRouter.use('/product-management/sub-categories', requirePermission('/product-management/sub-category'), subCategoryRouter)
apiRouter.use('/product-management/brands', requirePermission('/product-management/brand'), brandRouter)
apiRouter.use('/product-management/products', requirePermission('/product-management/products'), productRouter)
apiRouter.use('/product-management/units', requirePermission('/product-management/units'), unitRouter)
apiRouter.use('/product-management/sap-stocks', requirePermission('/product-management/sap-stock'), sapStockRouter)
apiRouter.use('/product-management/opening-stocks', requirePermission('/product-management/opening-stock'), openingStockRouter)
apiRouter.use('/product-management/branch-opening-quantities', requirePermission('/product-management/branch-opening-quantity'), branchOpeningQuantityRouter)
apiRouter.use('/product-management/warehouses', requirePermission('/product-management/ware-house'), warehouseRouter)

apiRouter.use('/masters/service-categories', serviceCategoryRouter)
apiRouter.use('/uploads', uploadRouter)

apiRouter.use('/hr-management/departments', requirePermission('/hr-management/departments'), departmentRouter)
apiRouter.use('/hr-management/designations', requirePermission('/hr-management/designation'), designationRouter)
apiRouter.use('/hr-management/divisions', requirePermission('/hr-management/division'), divisionRouter)
apiRouter.use('/hr-management/branches', requirePermission('/hr-management/branch'), branchRouter)
apiRouter.use('/hr-management/appraisals', requirePermission('/hr-management/appraisal-pms'), appraisalRouter)
apiRouter.use('/hr-management/resignations', requirePermission('/hr-management/resignation'), resignationRouter)
apiRouter.use('/hr-management/leaves', requirePermission('/hr-management/leaves'), leaveRouter)
apiRouter.use('/hr-management/holidays', requirePermission('/hr-management/holidays'), holidayRouter)
apiRouter.use('/hr-management/attendances', requirePermission('/hr-management/attendance-detail-report'), attendanceRouter)
apiRouter.use('/settings/roles', requirePermission('/settings/roles'), roleRouter)
apiRouter.use('/settings/permissions', requirePermission('/settings/permissions'), permissionRouter)
apiRouter.use('/account/payment-terms', requirePermission('/account/payment-terms'), paymentTermRouter)
apiRouter.use('/account/expense-types', requirePermission('/account/expenses-type'), expenseTypeRouter)
apiRouter.use('/account/expenses', requirePermission('/account/expense'), expenseRouter)
apiRouter.use('/account/expense-logs', requirePermission('/account/expense-log'), expenseLogRouter)
apiRouter.use('/account/estimates', requirePermission('/account/estimate'), estimateRouter)
apiRouter.use('/account/invoices', requirePermission('/account/invoice'), invoiceRouter)
apiRouter.use('/account/payments', requirePermission('/account/payments'), paymentRouter)
apiRouter.use('/settings/invoice-settings', requirePermission('/settings/invoice-setting'), invoiceSettingRouter)
apiRouter.use('/customers/customers', requirePermission('/customers/customer-master'), customerRouter)
apiRouter.use('/customer-management/distributors', requirePermission('/customer-management/distributor'), distributorRouter)
apiRouter.use('/customer-management/outlets', requirePermission(outletPage), outletRouter)
apiRouter.use('/account/expense-classes', requirePermission('/account/expenses-type'), expenseClassRouter)
apiRouter.use('/account/allowance-types', requirePermission('/account/expenses-type'), allowanceTypeRouter)
apiRouter.use('/account/payrolls', requirePermission('/account/expenses-type'), payrollRouter)
