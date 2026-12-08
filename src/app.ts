import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import morgan from 'morgan'
import { env } from './config/env.js'
import { errorHandler, notFoundHandler } from './core/errorHandler.js'
import { UPLOAD_DIR } from './modules/uploads/upload.routes.js'
import { apiRouter } from './routes/index.js'

export function createApp() {
  const app = express()
  // Images are loaded by the frontend from another origin, so allow cross-origin reads of /uploads.
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
  app.use(cors({ origin: env.corsOrigin.split(',') }))
  app.use(express.json({ limit: '2mb' })) // Excel imports send many rows at once
  if (env.nodeEnv !== 'test') app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'))

  app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d', fallthrough: false }))
  app.use('/api', apiRouter)
  app.use(notFoundHandler)
  app.use(errorHandler)
  return app
}
