const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000'

export class ApiError extends Error {
  status: number
  details: unknown
  constructor(status: number, message: string, details?: unknown) {
    super(message)
    this.status = status
    this.details = details
  }
}

export async function http<T>(path: string, options: RequestInit = {}): Promise<T> {
  const { headers, ...requestOptions } = options
  let res: Response
  try {
    res = await fetch(BASE_URL + path, {
      ...requestOptions,
      credentials: requestOptions.credentials ?? 'include',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(0, 'Unable to reach the Vendra API. Check your connection and API URL.')
  }

  const contentType = res.headers.get('content-type') ?? ''
  const body = contentType.includes('application/json') ? await res.json() : undefined
  if (!res.ok) {
    if (res.status === 401 && !['/auth/login', '/auth/register', '/auth/me'].includes(path)) {
      window.dispatchEvent(new Event('smartstock:unauthorized'))
    }
    const message = typeof body?.message === 'string'
      ? body.message
      : Array.isArray(body?.message)
        ? body.message.filter((item: unknown): item is string => typeof item === 'string').join(', ')
      : res.status === 401
        ? 'Please sign in to continue.'
        : res.status === 403
          ? 'You do not have permission to perform this action.'
          : `Request failed (${res.status})`
    throw new ApiError(res.status, message, body)
  }
  return body as T
}