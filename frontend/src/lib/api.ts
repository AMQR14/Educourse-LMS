export type ApiErrorPayload = {
  message?: string
  errors?: Record<string, string[]>
}

export class ApiError extends Error {
  readonly status: number
  readonly errors?: Record<string, string[]>

  constructor(status: number, payload: ApiErrorPayload) {
    const validationDetails = Object.values(payload.errors ?? {}).flat().join(' ')
    const message = payload.message || `Permintaan gagal (HTTP ${status}).`
    super(validationDetails ? `${message} ${validationDetails}` : message)
    this.name = 'ApiError'
    this.status = status
    this.errors = payload.errors
  }
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '')
const TOKEN_KEY = 'mylms.accessToken'

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null
  return window.sessionStorage.getItem(TOKEN_KEY)
}

export function saveAccessToken(token: string): void {
  window.sessionStorage.setItem(TOKEN_KEY, token)
}

export function clearAccessToken(): void {
  if (typeof window !== 'undefined') window.sessionStorage.removeItem(TOKEN_KEY)
}

function notifyUnauthorized(): void {
  if (typeof window === 'undefined') return
  clearAccessToken()
  window.dispatchEvent(new Event('mylms:unauthorized'))
}

type ApiRequestOptions = Omit<RequestInit, 'body' | 'headers'> & {
  body?: unknown
  headers?: HeadersInit
  authenticated?: boolean
  token?: string | null
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  if (!API_BASE_URL) {
    throw new Error('NEXT_PUBLIC_API_URL belum dikonfigurasi.')
  }

  const { body, headers: suppliedHeaders, authenticated = true, token, ...requestOptions } = options
  const headers = new Headers(suppliedHeaders)
  headers.set('Accept', 'application/json')

  const requestToken = token === undefined ? getAccessToken() : token
  if (authenticated && requestToken) headers.set('Authorization', `Bearer ${requestToken}`)

  let requestBody: BodyInit | undefined
  if (body instanceof FormData) {
    requestBody = body
  } else if (body !== undefined) {
    headers.set('Content-Type', 'application/json')
    requestBody = JSON.stringify(body)
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`, {
      ...requestOptions,
      headers,
      body: requestBody,
      cache: 'no-store',
    })
  } catch {
    throw new Error('Tidak dapat terhubung ke server API. Periksa server Laravel dan koneksi jaringan.')
  }

  const contentType = response.headers.get('content-type') ?? ''
  const payload: unknown = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : null

  if (response.status === 401 && authenticated) notifyUnauthorized()

  if (!response.ok) {
    const errorPayload = payload && typeof payload === 'object' ? (payload as ApiErrorPayload) : {}
    throw new ApiError(response.status, errorPayload)
  }

  return payload as T
}

export type ApiDownload = {
  blob: Blob
  filename: string
}

export async function apiDownload(path: string, fallbackName: string): Promise<ApiDownload> {
  if (!API_BASE_URL) throw new Error('NEXT_PUBLIC_API_URL belum dikonfigurasi.')

  const headers = new Headers({ Accept: '*/*' })
  const token = getAccessToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`, {
      headers,
      cache: 'no-store',
    })
  } catch {
    throw new Error('Tidak dapat mengunduh file dari server API.')
  }

  if (response.status === 401) notifyUnauthorized()
  if (!response.ok) {
    const payload: unknown = response.headers.get('content-type')?.includes('application/json')
      ? await response.json().catch(() => null)
      : null
    const errorPayload = payload && typeof payload === 'object' ? (payload as ApiErrorPayload) : {}
    throw new ApiError(response.status, errorPayload)
  }

  const disposition = response.headers.get('content-disposition') ?? ''
  const encodedName = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1]
  const plainName = disposition.match(/filename="?([^";]+)"?/i)?.[1]
  const filename = encodedName
    ? decodeURIComponent(encodedName)
    : plainName || fallbackName

  return { blob: await response.blob(), filename }
}

export async function saveDownload(path: string, fallbackName: string): Promise<void> {
  const { blob, filename } = await apiDownload(path, fallbackName)
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}
