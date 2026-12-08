import type { BaseRepository } from './BaseRepository.js'
import { BaseService, type ServiceRules } from './BaseService.js'

interface DocumentOptions {
  /** Name of the child rows saved together with the record (e.g. 'details'). */
  childKey: string
  /** Reshape the data first (e.g. add totals). */
  prepare?: (data: Record<string, unknown>) => Record<string, unknown>
  /** Fill this field with PREFIX + id when it was left blank (e.g. INV-000012). */
  numbering?: { field: string; prefix: string }
}

/**
 * A record saved together with its child rows (estimate + details, payment + details...).
 * Create adds the children; update replaces them with the rows that were sent.
 */
class DocumentService extends BaseService {
  constructor(repository: BaseRepository, entityName: string, rules: ServiceRules | undefined, private readonly options: DocumentOptions) {
    super(repository, entityName, rules)
  }

  private nest(data: Record<string, unknown>, replace: boolean) {
    const { childKey, prepare } = this.options
    const prepared = prepare ? prepare(data) : data
    const children = prepared[childKey]
    if (!Array.isArray(children)) return prepared
    return { ...prepared, [childKey]: replace ? { deleteMany: {}, create: children } : { create: children } }
  }

  async create(data: Record<string, unknown>) {
    const record: any = await super.create(this.nest(data, false))
    const { numbering } = this.options
    if (numbering && !record[numbering.field]) {
      return this.repository.update(record.id, { [numbering.field]: `${numbering.prefix}${String(record.id).padStart(6, '0')}` })
    }
    return record
  }

  async update(id: number, data: Record<string, unknown>) {
    return super.update(id, this.nest(data, true))
  }
}

export const documentService = (options: DocumentOptions) =>
  (repository: BaseRepository, entityName: string, rules?: ServiceRules) => new DocumentService(repository, entityName, rules, options)
