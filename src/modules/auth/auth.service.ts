import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { env } from '../../config/env.js'
import { prisma } from '../../config/prisma.js'
import { ApiError } from '../../core/ApiError.js'
import { getAccess } from './access.service.js'

// Compared against when the user does not exist, so response time doesn't reveal valid logins.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10)
const INVALID = 'Invalid email/mobile or password'

const publicUser = { id: true, firstName: true, lastName: true, email: true, mobile: true, roles: true, designation: true, employeeCode: true } as const

export interface TokenPayload { sub: string; roles: string[] }

export class AuthService {
  async login(identifier: string, password: string) {
    const id = identifier.trim()
    const user = await prisma.user.findFirst({
      where: { OR: [{ email: id.toLowerCase() }, { mobile: id }] },
    })

    const passwordOk = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH)
    if (!user || !passwordOk) throw ApiError.unauthorized(INVALID)
    if (user.status !== 'ACTIVE') throw new ApiError(403, 'Your account is not active. Please contact the administrator.')

    const payload: TokenPayload = { sub: String(user.id), roles: user.roles }
    const token = jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'] })
    return { token, user: await this.getProfile(user.id) }
  }

  async getProfile(id: number) {
    const user = await prisma.user.findUnique({ where: { id }, select: publicUser })
    if (!user) throw ApiError.unauthorized()
    return { ...user, access: await getAccess(user.roles) }
  }

  verifyToken(token: string): TokenPayload {
    try {
      return jwt.verify(token, env.jwtSecret) as TokenPayload
    } catch {
      throw ApiError.unauthorized('Session expired. Please sign in again.')
    }
  }
}
