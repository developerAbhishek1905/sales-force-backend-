import bcrypt from 'bcryptjs'
import { BaseService } from '../../core/BaseService.js'

const SALT_ROUNDS = 10
const connectIds = (ids: number[]) => ids.map((id) => ({ id }))

/** User rules on top of the generic CRUD: hash the password, link assigned cities. */
export class UserService extends BaseService {
  async create(data: Record<string, any>) {
    const { password, cityIds, ...rest } = data
    return this.repository.create({
      ...rest,
      passwordHash: await bcrypt.hash(password, SALT_ROUNDS),
      ...(cityIds && { cities: { connect: connectIds(cityIds) } }),
    })
  }

  async update(id: number, data: Record<string, any>) {
    await this.getById(id)
    const { password, cityIds, ...rest } = data
    return this.repository.update(id, {
      ...rest,
      ...(password && { passwordHash: await bcrypt.hash(password, SALT_ROUNDS) }),
      ...(cityIds && { cities: { set: connectIds(cityIds) } }),
    })
  }
}
