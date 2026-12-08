/** Error with an HTTP status, safe to show to API clients. */
export class ApiError extends Error {
  constructor(public readonly status: number, message: string, public readonly details?: unknown) {
    super(message)
  }

  static badRequest(message: string, details?: unknown) { return new ApiError(400, message, details) }
  static unauthorized(message = 'Authentication required') { return new ApiError(401, message) }
  static notFound(message = 'Resource not found') { return new ApiError(404, message) }
  static conflict(message: string) { return new ApiError(409, message) }
}
