import { Router } from 'express'
import { z } from 'zod'
import { authenticate } from './auth.middleware.js'
import { AuthService } from './auth.service.js'

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Email or mobile is required'),
  password: z.string().min(1, 'Password is required'),
})

const service = new AuthService()
export const authRouter = Router()

authRouter.post('/login', async (req, res, next) => {
  try {
    const { identifier, password } = loginSchema.parse(req.body)
    res.json({ data: await service.login(identifier, password) })
  } catch (error) {
    next(error)
  }
})

authRouter.get('/me', authenticate, async (req, res, next) => {
  try {
    res.json({ data: await service.getProfile(req.user!.id) })
  } catch (error) {
    next(error)
  }
})
