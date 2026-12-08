import { Router } from 'express'
import { BaseController, type ControllerOptions } from './BaseController.js'
import { BaseRepository, type CrudDelegate, type RepositoryOptions } from './BaseRepository.js'
import { BaseService, type ServiceRules } from './BaseService.js'

interface CrudModuleConfig extends ControllerOptions, RepositoryOptions {
  delegate: CrudDelegate // e.g. prisma.country
  entityName: string
  /** Business rules: duplicate checks and "still in use" delete guards. */
  rules?: ServiceRules
  /** Use a custom service (extra business rules) instead of the default one. */
  createService?: (repository: BaseRepository, entityName: string, rules?: ServiceRules) => BaseService
}

/**
 * Wires repository -> service -> controller -> router for a standard CRUD resource.
 * A new master-data module is just a schema + this call (see modules/addressManagement).
 */
export function createCrudModule({
  delegate, entityName, schema, filterKeys, textFilterKeys, trackCreator, trackUpdater, mapImportRow, searchFields, include, omit, softDelete, rules, createService,
}: CrudModuleConfig) {
  const repository = new BaseRepository(delegate, { searchFields, include, omit, softDelete })
  const service = createService ? createService(repository, entityName, rules) : new BaseService(repository, entityName, rules)
  const controller = new BaseController(service, { schema, filterKeys, textFilterKeys, trackCreator, trackUpdater, mapImportRow })

  const router = Router()
  router.get('/', controller.list)
  router.post('/import', controller.importRows) // bulk create from Excel
  router.post('/', controller.create)
  router.get('/:id', controller.getById)
  router.patch('/:id', controller.update)
  router.delete('/:id', controller.remove)
  return router
}
