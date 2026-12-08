import type { Request, Response } from 'express'
import { z } from 'zod'
import { statusSchema } from './schemas.js'
import { describeError } from './errorHandler.js'
import type { BaseService } from './BaseService.js'

export interface ControllerOptions {
  /** Body schema for create. Update uses the same schema with all fields optional. */
  schema: z.ZodObject<z.ZodRawShape>
  /** Integer query filters this module accepts, e.g. ['countryId'] -> GET /states?countryId=1 */
  filterKeys?: string[]
  /** Text query filters (exact match), e.g. ['type'] -> GET /outlets?type=MECHANIC */
  textFilterKeys?: string[]
  /** On create, store the signed-in user's name in `createdBy` (taken from the token, never from the request body). */
  trackCreator?: boolean
  /** On update, store the signed-in user's name in `updatedBy`. */
  trackUpdater?: boolean
  /** Import only: turn Excel-friendly values (e.g. a country NAME) into what the schema expects (countryId). */
  mapImportRow?: (row: Record<string, unknown>) => Promise<Record<string, unknown>>
}

const MAX_IMPORT_ROWS = 500
const importBody = z.object({ rows: z.array(z.record(z.string(), z.unknown())).min(1, 'No rows to import').max(MAX_IMPORT_ROWS, `Import at most ${MAX_IMPORT_ROWS} rows at a time`) })

const idParam = z.object({ id: z.coerce.number().int().positive() })

/** HTTP only: validates input, calls the service, shapes the response. */
export class BaseController {
  private readonly listQuery: z.ZodObject<z.ZodRawShape>

  constructor(private readonly service: BaseService, private readonly options: ControllerOptions) {
    const filters = Object.fromEntries((options.filterKeys ?? []).map((key) => [key, z.coerce.number().int().optional()]))
    const textFilters = Object.fromEntries((options.textFilterKeys ?? []).map((key) => [key, z.string().trim().optional()]))
    this.listQuery = z.object({
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(1000).default(10),
      search: z.string().trim().optional(),
      status: statusSchema.optional(),
      ...filters,
      ...textFilters,
    })
  }

  // Arrow functions so they can be passed straight to the router.
  list = async (req: Request, res: Response) => {
    const { page, pageSize, search, ...rest } = this.listQuery.parse(req.query) as Record<string, any>
    const filters = Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined))
    res.json(await this.service.list({ page, pageSize, search, filters }))
  }

  getById = async (req: Request, res: Response) => {
    const { id } = idParam.parse(req.params)
    res.json({ data: await this.service.getById(id) })
  }

  create = async (req: Request, res: Response) => {
    const parsed = this.options.schema.parse(req.body)
    const body = this.options.trackCreator ? { ...parsed, createdBy: req.user?.name } : parsed
    res.status(201).json({ data: await this.service.create(body) })
  }

  /**
   * Bulk create from an Excel upload. Every row is validated like a normal create; good rows are saved,
   * bad rows are reported (with their Excel row number in `_row`) instead of failing the whole file.
   */
  importRows = async (req: Request, res: Response) => {
    const { rows } = importBody.parse(req.body)
    const errors: { row: number; message: string }[] = []
    let created = 0

    for (const [index, raw] of rows.entries()) {
      const { _row, ...input } = raw
      try {
        const mapped = this.options.mapImportRow ? await this.options.mapImportRow(input) : input
        const parsed = this.options.schema.parse(mapped)
        await this.service.create(this.options.trackCreator ? { ...parsed, createdBy: req.user?.name } : parsed)
        created++
      } catch (error) {
        errors.push({ row: typeof _row === 'number' ? _row : index + 2, message: describeError(error) })
      }
    }
    res.json({ data: { total: rows.length, created, failed: errors.length, errors } })
  }

  update = async (req: Request, res: Response) => {
    const { id } = idParam.parse(req.params)
    const parsed = this.options.schema.partial().parse(req.body)
    const body = this.options.trackUpdater ? { ...parsed, updatedBy: req.user?.name } : parsed
    res.json({ data: await this.service.update(id, body) })
  }

  remove = async (req: Request, res: Response) => {
    const { id } = idParam.parse(req.params)
    await this.service.remove(id)
    res.status(204).send()
  }
}
