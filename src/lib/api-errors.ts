import { NextResponse } from 'next/server'

/**
 * standard API error response format*/
interface ApiErrorResponse {
  error: string
  code?: string
  details?: unknown
}

/*** create a standardized error response*/
export function apiError(
  message: string,
  status: number = 500,
  code?: string,
  details?: unknown
): NextResponse<ApiErrorResponse> {
  const response: ApiErrorResponse = { error: message }
  
  if (code) {
    response.code = code
  }
  
  // Only include details in development
  if (details && process.env.NODE_ENV === 'development') {
    response.details = details
  }
  
  return NextResponse.json(response, { status })
}

/**
 * common error responses*/
export const ApiErrors = {
  // 400 Bad Request
  badRequest: (message = 'Bad request', details?: unknown) => 
    apiError(message, 400, 'BAD_REQUEST', details),
  
  validationError: (message = 'Validation failed', details?: unknown) => 
    apiError(message, 400, 'VALIDATION_ERROR', details),
  
  // 401 Unauthorized
  unauthorized: (message = 'Authentication required') => 
    apiError(message, 401, 'UNAUTHORIZED'),
  
  // 403 Forbidden
  forbidden: (message = 'Access denied') => 
    apiError(message, 403, 'FORBIDDEN'),
  
  // 404 Not Found
  notFound: (resource = 'Resource') => 
    apiError(`${resource} not found`, 404, 'NOT_FOUND'),
  
  // 409 Conflict
  conflict: (message = 'Resource already exists') => 
    apiError(message, 409, 'CONFLICT'),
  
  // 500 Internal Server Error
  serverError: (message = 'Internal server error', details?: unknown) => 
    apiError(message, 500, 'SERVER_ERROR', details),
  
  // Database error
  databaseError: (details?: unknown) => 
    apiError('Database operation failed', 500, 'DATABASE_ERROR', details),
}

/*** wrap async route handler with error catching */
export function withErrorHandler<T>(
  handler: () => Promise<NextResponse<T>>
): Promise<NextResponse<T | ApiErrorResponse>> {
  return handler().catch((error: Error) => {
    console.error('API Error:', error)
    return ApiErrors.serverError('An unexpected error occurred', error.message)
  })
}
