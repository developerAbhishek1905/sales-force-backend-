import { ApiError } from './ApiError.js'
import type { BaseRepository, ListParams } from './BaseRepository.js'

/** Values that must be unique together, e.g. { fields: ['name', 'categoryId'], label: 'Sub category' }. Blank values are skipped. */
export interface UniqueRule { fields: string[]; label: string }

/** Blocks deleting a row that other rows still use, e.g. a category that still has products. */
export interface InUseRule {
  delegate: { count(args: any): Promise<number> }
  field: string
  label: string
  softDelete?: boolean
}

export interface ServiceRules { unique?: UniqueRule[]; inUseBy?: InUseRule[] }

/** Business rules live here (e.g. "not found", "already exists"). Override per module when real rules appear. */
export class BaseService {
  constructor(protected readonly repository: BaseRepository, private readonly entityName: string, private readonly rules: ServiceRules = {}) {}

  async list(params: ListParams) {
    const { data, total } = await this.repository.list(params)
    return { data, meta: { page: params.page, pageSize: params.pageSize, total, totalPages: Math.max(1, Math.ceil(total / params.pageSize)) } }
  }

  async getById(id: number) {
    const record = await this.repository.findById(id)
    if (!record) throw ApiError.notFound(`${this.entityName} not found`)
    return record
  }

  async create(data: Record<string, unknown>) {
    await this.assertUnique(data)
    return this.repository.create(data)
  }

  async update(id: number, data: Record<string, unknown>) {
    const existing = await this.getById(id)
    await this.assertUnique({ ...existing, ...data }, id)
    return this.repository.update(id, data)
  }

  async remove(id: number) {
    await this.getById(id)
    for (const dep of this.rules.inUseBy ?? []) {
      const count = await dep.delegate.count({ where: { [dep.field]: id, ...(dep.softDelete && { deletedAt: null }) } })
      if (count > 0) throw ApiError.conflict(`Cannot delete: it is used by ${count} ${dep.label}`)
    }
    await this.repository.remove(id)
  }

  /** Case-insensitive duplicate check among the rows that still exist. */
  private async assertUnique(data: Record<string, unknown>, ignoreId?: number) {
    for (const rule of this.rules.unique ?? []) {
      const where: Record<string, unknown> = { ...this.repository.activeFilter }
      const complete = rule.fields.every((field) => {
        const value = data[field]
        if (value === undefined || value === null || value === '') return false
        where[field] = typeof value === 'string' ? { equals: value.trim(), mode: 'insensitive' } : value
        return true
      })
      if (!complete) continue
      if (ignoreId) where.NOT = { id: ignoreId }
      if (await this.repository.exists(where)) throw ApiError.conflict(`${rule.label} already exists`)
    }
  }
}
