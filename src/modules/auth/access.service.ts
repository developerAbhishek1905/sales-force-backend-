import { prisma } from '../../config/prisma.js'

export interface PageAccess { canView: boolean; canAdd: boolean; canEdit: boolean; canDelete: boolean }
export interface Access {
  /** superadmin: every page, every action, whatever the Permissions page says. */
  superAdmin: boolean
  /** Page path (e.g. /hr-management/branch) -> what the user may do there. Empty for a superadmin. */
  pages: Record<string, PageAccess>
}

const SUPER_ADMIN = 'superadmin'

/**
 * What a user may do, worked out from their role names (users keep role names in `roles`):
 * the superadmin role has everything; any other role only has what the Permissions page gave it,
 * and a user with several roles gets the combination of them all.
 */
export async function getAccess(roleNames: string[]): Promise<Access> {
  if (roleNames.some((r) => r.trim().toLowerCase() === SUPER_ADMIN)) return { superAdmin: true, pages: {} }
  if (roleNames.length === 0) return { superAdmin: false, pages: {} }

  const roles = await prisma.role.findMany({
    where: { deletedAt: null, status: 'ACTIVE', OR: roleNames.map((name) => ({ name: { equals: name.trim(), mode: 'insensitive' as const } })) },
    select: { id: true },
  })
  if (roles.length === 0) return { superAdmin: false, pages: {} }

  const rows = await prisma.rolePermission.findMany({ where: { roleId: { in: roles.map((r) => r.id) } } })
  const pages: Record<string, PageAccess> = {}
  for (const row of rows) {
    const current = pages[row.page] ?? { canView: false, canAdd: false, canEdit: false, canDelete: false }
    pages[row.page] = {
      canView: current.canView || row.canView || row.canAdd || row.canEdit || row.canDelete,
      canAdd: current.canAdd || row.canAdd,
      canEdit: current.canEdit || row.canEdit,
      canDelete: current.canDelete || row.canDelete,
    }
  }
  return { superAdmin: false, pages }
}
