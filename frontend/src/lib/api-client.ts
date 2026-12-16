/**
 * Central HTTP client for the AuditForge FastAPI service.
 *
 * The frontend ships in mock mode by default (`VITE_USE_MOCK_API=true`).
 * Live endpoint paths used by the service layer are a proposed contract and
 * must be verified against the backend OpenAPI schema before enabling them.
 *
 * Authentication uses the backend session cookie (`credentials: "include"`).
 * Provider API keys are posted to the backend on save and are never placed in
 * browser storage, URLs, or logs.
 */

export const USE_MOCK_API = import.meta.env.VITE_USE_MOCK_API !== 'false'

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000').replace(
  /\/$/,
  '',
)

export class ApiError extends Error {
  readonly status: number
  readonly detail: string | null

  constructor(message: string, status = 0, detail: string | null = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
  timeoutMs?: number
}

interface ErrorPayload {
  detail?: unknown
  message?: unknown
}

function assertSecureApiUrl(url: string): void {
  if (!import.meta.env.PROD) return
  try {
    const parsed = new URL(url)
    const localHost = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'
    if (parsed.protocol === 'http:' && !localHost) {
      throw new ApiError(
        'The API URL must use HTTPS in production. Refusing to send credentials over plain HTTP.',
        0,
      )
    }
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('VITE_API_BASE_URL is not a valid URL.', 0)
  }
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === 'object') {
    const candidate = payload as ErrorPayload
    if (typeof candidate.detail === 'string') return candidate.detail
    if (typeof candidate.message === 'string') return candidate.message
  }
  return fallback
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`
  assertSecureApiUrl(url)

  const controller = new AbortController()
  const timeoutMs = options.timeoutMs ?? 15_000
  let timedOut = false
  const timeout = window.setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  const abortFromParent = () => controller.abort()
  options.signal?.addEventListener('abort', abortFromParent, { once: true })

  try {
    const response = await fetch(url, {
      method: options.method ?? 'GET',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
      cache: 'no-store',
    })

    if (response.status === 401) {
      window.dispatchEvent(new CustomEvent('auditforge:unauthorized'))
    }

    if (!response.ok) {
      let payload: unknown = null
      try {
        payload = await response.json()
      } catch {
        payload = null
      }
      throw new ApiError(
        extractErrorMessage(payload, `Request failed with status ${response.status}.`),
        response.status,
        null,
      )
    }

    if (response.status === 204) return undefined as T
    return (await response.json()) as T
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (timedOut) throw new ApiError('The API request timed out. Please try again.', 0)
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError('The request was cancelled.', 0)
    }
    throw new ApiError(
      'Could not reach the AuditForge API. Check that the backend is running and try again.',
      0,
    )
  } finally {
    window.clearTimeout(timeout)
    options.signal?.removeEventListener('abort', abortFromParent)
  }
}
