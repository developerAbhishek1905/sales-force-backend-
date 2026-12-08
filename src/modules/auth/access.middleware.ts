import type { Request, RequestHandler } from 'express'
import { ApiError } from '../../core/ApiError.js'
import { getAccess, type PageAccess } from './access.service.js'

type PageResolver = string | ((req: Request) => Promise<string | null> | string | null)

const WRITE_ACTION: Record<string, { key: keyof PageAccess; verb: string }> = {
  POST: { key: 'canAdd', verb: 'add' },
  PUT: { key: 'canEdit', verb: 'edit' },
  PATCH: { key: 'canEdit', verb: 'edit' },
  DELETE: { key: 'canDelete', verb: 'delete' },
}

/**
 * Blocks add / edit / delete on a module's API unless the user's roles allow it on that page
 * (superadmin always may). Reading is left open to any signed-in user, because forms fill their
 * dropdowns (countries, employees, branches...) from other modules' lists; the app hides pages
 * the user may not view. Use after `authenticate`.
 */
export const requirePermission = (page: PageResolver): RequestHandler => async (req, _res, next) => {
  try {
    const action = WRITE_ACTION[req.method]
    if (!action) return next()

    const access = await getAccess(req.user?.roles ?? [])
    if (access.superAdmin) return next()

    const path = typeof page === 'string' ? page : await page(req)
    if (!path || !access.pages[path]?.[action.key]) {
      throw new ApiError(403, `You do not have permission to ${action.verb} here`)
    }
    next()
  } catch (error) {
    next(error)
  }
}

const mentionsSuperAdmin = (roles: unknown) =>
  (Array.isArray(roles) ? roles : String(roles ?? '').split(',')).some((r) => String(r).trim().toLowerCase() === 'superadmin')

/** Only a superadmin may give the superadmin role to someone (otherwise anyone who can edit users could promote themselves). */
export const forbidSuperAdminGrant: RequestHandler = (req, _res, next) => {
  if (!['POST', 'PATCH', 'PUT'].includes(req.method)) return next()
  const rows: unknown[] = Array.isArray(req.body?.rows) ? req.body.rows : []
  const grants = mentionsSuperAdmin(req.body?.roles) || rows.some((r) => mentionsSuperAdmin((r as { roles?: unknown })?.roles))
  if (!grants || req.user?.roles.some((r) => r.trim().toLowerCase() === 'superadmin')) return next()
  next(new ApiError(403, 'Only a superadmin can give the superadmin role'))
}
