import type { ErrorRequestHandler, RequestHandler } from 'express'
import { ZodError } from 'zod'
import { ApiError } from './ApiError.js'

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`))
}

// Prisma error codes -> HTTP errors (checked by code, so no dependency on generated types)
const prismaErrorToApiError = (error: { code?: string; meta?: { target?: unknown } }): ApiError | null => {
  switch (error.code) {
    case 'P2002': return ApiError.conflict('A record with the same unique value already exists')
    case 'P2020': return ApiError.badRequest('A number is too large to be saved. Please check the number fields')
    case 'P2025': return ApiError.notFound()
    case 'P2003': return ApiError.conflict('This record is linked to other records (or the linked record does not exist)')
    default: return null
  }
}

export const toApiError = (error: unknown): ApiError => {
  if (error instanceof ApiError) return error
  if (error instanceof ZodError) return ApiError.badRequest('Validation failed', error.issues)
  if ((error as any)?.name === 'MulterError') {
    return ApiError.badRequest((error as any).code === 'LIMIT_FILE_SIZE' ? 'The file must be 5 MB or smaller' : 'Upload failed')
  }
  return prismaErrorToApiError(error as any) ?? new ApiError(500, 'Internal server error')
}

/** One-line, human readable reason (used for per-row import errors). */
export const describeError = (error: unknown): string => {
  const apiError = toApiError(error)
  if (Array.isArray(apiError.details)) {
    return apiError.details.map((d: any) => `${d.path?.join('.') || 'row'}: ${d.message}`).join('; ')
  }
  return apiError.message
}

/** One place that turns every thrown error into a consistent JSON response. */
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const apiError = toApiError(error)

  if (apiError.status >= 500) console.error(error)
  res.status(apiError.status).json({ message: apiError.message, details: apiError.details })
}
