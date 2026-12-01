/**
 *API Client with standardized error handling*/

export interface ApiError {
  error: string
  code?: string
  details?: unknown
}

export class ApiRequestError extends Error {
  status: number
  code?: string
  details?: unknown

  constructor(message: string, status: number, code?: string, details?: unknown) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
    this.code = code
    this.details = details
  }
}

interface RequestOptions extends RequestInit {
  timeout?: number
}

/*** Make an API request with standardized error handling*/
export async function apiRequest<T>(
  url: string,
  options: RequestOptions = {}
): Promise<T> {
  const { timeout = 30000, ...fetchOptions } = options

  // create abort controller for timeout
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeout)

  try {
    const response = await fetch(url, {
      ...fetchOptions,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...fetchOptions.headers,
      },
    })

    clearTimeout(timeoutId)

    // parse response
    const data = await response.json()

    // check for error response
    if (!response.ok) {
      const errorData = data as ApiError
      throw new ApiRequestError(
        errorData.error || 'Request failed',
        response.status,
        errorData.code,
        errorData.details
      )
    }

    return data as T
  } catch (error) {
    clearTimeout(timeoutId)

    // handle abort/timeout
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiRequestError('Request timed out', 408, 'TIMEOUT')
    }

    // handle network errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new ApiRequestError('Network error. Check your connection.', 0, 'NETWORK_ERROR')
    }

    // re throw ApiRequestError
    if (error instanceof ApiRequestError) {
      throw error
    }

    // handle other errors
    throw new ApiRequestError(
      error instanceof Error ? error.message : 'Unknown error',
      500,
      'UNKNOWN_ERROR'
    )
  }
}

/*** convenience methods for common HTTP verbs*/
export const api = {
  get: <T>(url: string, options?: RequestOptions) =>
    apiRequest<T>(url, { ...options, method: 'GET' }),

  post: <T>(url: string, body: unknown, options?: RequestOptions) =>
    apiRequest<T>(url, {
      ...options,
      method: 'POST',
      body: JSON.stringify(body),
    }),

  put: <T>(url: string, body: unknown, options?: RequestOptions) =>
    apiRequest<T>(url, {
      ...options,
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  patch: <T>(url: string, body: unknown, options?: RequestOptions) =>
    apiRequest<T>(url, {
      ...options,
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  delete: <T>(url: string, options?: RequestOptions) =>
    apiRequest<T>(url, { ...options, method: 'DELETE' }),
}
