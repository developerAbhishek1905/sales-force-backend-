/** The minimal part of a Prisma model delegate we rely on (every model has these). */
export interface CrudDelegate {
  findMany(args?: any): Promise<any[]>
  count(args?: any): Promise<number>
  findUnique(args: any): Promise<any | null>
  create(args: any): Promise<any>
  update(args: any): Promise<any>
  delete(args: any): Promise<any>
}

export interface ListParams {
  page: number
  pageSize: number
  search?: string
  filters: Record<string, unknown>
}

export interface RepositoryOptions {
  searchFields: string[]
  include?: Record<string, unknown>
  /** Fields never returned to clients, e.g. { passwordHash: true } */
  omit?: Record<string, boolean>
  /** Deleting sets `deletedAt` instead of removing the row; lists and lookups skip deleted rows. */
  softDelete?: boolean
}

/** Data access only: talks to Prisma, knows nothing about HTTP. */
export class BaseRepository {
  constructor(private readonly delegate: CrudDelegate, private readonly options: RepositoryOptions) {}

  /** Extra `where` that hides soft-deleted rows (empty when the model is hard-deleted). */
  get activeFilter(): Record<string, unknown> {
    return this.options.softDelete ? { deletedAt: null } : {}
  }

  async exists(where: Record<string, unknown>) {
    return (await this.delegate.count({ where })) > 0
  }

  async list({ page, pageSize, search, filters }: ListParams) {
    const where: Record<string, unknown> = { ...filters, ...this.activeFilter }
    if (search && this.options.searchFields.length) {
      where.OR = this.options.searchFields.map((field) => ({ [field]: { contains: search, mode: 'insensitive' } }))
    }
    const [data, total] = await Promise.all([
      this.delegate.findMany({ where, include: this.options.include, omit: this.options.omit, orderBy: { id: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      this.delegate.count({ where }),
    ])
    return { data, total }
  }

  findById(id: number) {
    return this.delegate.findUnique({ where: { id, ...this.activeFilter }, include: this.options.include, omit: this.options.omit })
  }

  create(data: Record<string, unknown>) {
    return this.delegate.create({ data, include: this.options.include, omit: this.options.omit })
  }

  update(id: number, data: Record<string, unknown>) {
    return this.delegate.update({ where: { id }, data, include: this.options.include, omit: this.options.omit })
  }

  remove(id: number) {
    if (this.options.softDelete) return this.delegate.update({ where: { id }, data: { deletedAt: new Date() } })
    return this.delegate.delete({ where: { id } })
  }
}
