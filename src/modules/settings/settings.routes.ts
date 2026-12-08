import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../../config/prisma.js'
import { ApiError } from '../../core/ApiError.js'
import { createCrudModule } from '../../core/createCrudModule.js'
import { optionalText, requiredText, statusSchema } from '../../core/schemas.js'

export const roleRouter = createCrudModule({
  trackCreator: true,
  trackUpdater: true,
  softDelete: true,
  delegate: prisma.role,
  entityName: 'Role',
  searchFields: ['name', 'description'],
  schema: z.object({ name: requiredText, description: optionalText, status: statusSchema.optional() }),
  rules: { unique: [{ fields: ['name'], label: 'A role with this name' }] },
})

// ---- Permissions: what each role may do on each page ----

const permissionBody = z.object({
  permissions: z.array(z.object({
    page: z.string().trim().min(1).max(200),
    canView: z.boolean(),
    canAdd: z.boolean(),
    canEdit: z.boolean(),
    canDelete: z.boolean(),
  })).max(500),
})

async function activeRoleId(raw: string) {
  const id = Number(raw)
  const role = Number.isInteger(id) ? await prisma.role.findFirst({ where: { id, deletedAt: null }, select: { id: true } }) : null
  if (!role) throw ApiError.notFound('Role not found')
  return role.id
}

export const permissionRouter = Router()

permissionRouter.get('/:roleId', async (req, res) => {
  const roleId = await activeRoleId(req.params.roleId)
  const data = await prisma.rolePermission.findMany({
    where: { roleId }, select: { page: true, canView: true, canAdd: true, canEdit: true, canDelete: true },
  })
  res.json({ data })
})

// Saves the whole matrix for the role at once. Pages with nothing ticked are not stored.
permissionRouter.put('/:roleId', async (req, res) => {
  const roleId = await activeRoleId(req.params.roleId)
  const { permissions } = permissionBody.parse(req.body)
  const rows = permissions
    .filter((p) => p.canView || p.canAdd || p.canEdit || p.canDelete)
    .map((p) => ({ ...p, canView: p.canView || p.canAdd || p.canEdit || p.canDelete, roleId }))
  await prisma.$transaction([
    prisma.rolePermission.deleteMany({ where: { roleId } }),
    prisma.rolePermission.createMany({ data: rows }),
  ])
  res.json({ data: { saved: rows.length } })
})
