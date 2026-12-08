import type { RequestHandler } from 'express'
import { prisma } from '../../config/prisma.js'
import { ApiError } from '../../core/ApiError.js'
import { AuthService } from './auth.service.js'

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** The signed-in user, set by `authenticate`. */
      user?: { id: number; name: string; roles: string[] }
    }
  }
}

const authService = new AuthService()

/** Requires `Authorization: Bearer <token>` and a still-active user; sets req.user. */
export const authenticate: RequestHandler = async (req, _res, next) => {
  try {
    const [scheme, token] = (req.headers.authorization ?? '').split(' ')
    if (scheme !== 'Bearer' || !token) throw ApiError.unauthorized()

    const payload = authService.verifyToken(token)
    const user = await prisma.user.findUnique({
      where: { id: Number(payload.sub) },
      select: { id: true, firstName: true, lastName: true, roles: true, status: true },
    })
    if (!user || user.status !== 'ACTIVE') throw ApiError.unauthorized('Session expired. Please sign in again.')

    req.user = { id: user.id, name: `${user.firstName} ${user.lastName}`.trim(), roles: user.roles }
    next()
  } catch (error) {
    next(error)
  }
}
