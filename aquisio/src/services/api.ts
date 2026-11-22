import { DIRECT_ACCESS_ENABLED } from '../config/directAccess'

export const API_URL = import.meta.env.VITE_API_URL ?? '/api'
const TENANT_STORAGE_KEY = 'aquisio_tenant_context'
const DEFAULT_TIMEOUT_MS = 60_000

export type StoredTenantContext = {
  empresaId: number
  estabelecimentoId?: number
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly kind: 'http' | 'network' | 'response' = 'response',
    public readonly errors?: Record<string, string[] | string>,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export type ApiRequestOptions = RequestInit & {
  includeTenantContext?: boolean
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
}

function getStorage(): Storage | null {
  try {
    // Tenant selection is contextual state, not an authentication credential.
    // Keep it out of persistent storage so shared browsers do not retain it.
    return typeof window === 'undefined' ? null : window.sessionStorage
  } catch {
    return null
  }
}

export function readTenantContext(): StoredTenantContext | null {
  try {
    const storage = getStorage()
    const raw = storage?.getItem(TENANT_STORAGE_KEY)
    if (!raw) return null

    const value: unknown = JSON.parse(raw)
    if (!value || typeof value !== 'object' || !isPositiveInteger((value as { empresaId?: unknown }).empresaId)) {
      storage?.removeItem(TENANT_STORAGE_KEY)
      return null
    }

    const estabelecimentoId = (value as { estabelecimentoId?: unknown }).estabelecimentoId
    if (estabelecimentoId !== undefined && !isPositiveInteger(estabelecimentoId)) {
      storage?.removeItem(TENANT_STORAGE_KEY)
      return null
    }

    return { empresaId: (value as { empresaId: number }).empresaId, ...(estabelecimentoId === undefined ? {} : { estabelecimentoId }) }
  } catch {
    try { getStorage()?.removeItem(TENANT_STORAGE_KEY) } catch { }
    return null
  }
}

export function clearTenantContext(): void {
  try {
    getStorage()?.removeItem(TENANT_STORAGE_KEY)
  } catch { }
}

function getTenantHeaders(): Record<string, string> {
  const context = readTenantContext()
  return {
    ...(context ? { 'X-Empresa-Id': String(context.empresaId) } : {}),
    ...(context?.estabelecimentoId ? { 'X-Estabelecimento-Id': String(context.estabelecimentoId) } : {}),
  }
}

export async function ensureCsrfCookie(): Promise<void> {
  await fetch(`${API_URL}/sanctum/csrf-cookie`, { credentials: 'include', headers: { Accept: 'application/json' } })
}

function csrfToken(): string | null {
  const value = document.cookie.split('; ').find((item) => item.startsWith('XSRF-TOKEN='))?.split('=').slice(1).join('=')
  return value ? decodeURIComponent(value) : null
}

export function getCsrfHeaders(): Record<string, string> {
  const token = csrfToken()
  return token ? { 'X-XSRF-TOKEN': token } : {}
}

async function executeApiRequest(path: string, options: ApiRequestOptions | undefined, defaultAccept: string): Promise<Response> {
  const { includeTenantContext = true, ...requestOptions } = options ?? {}
  const headers = new Headers(requestOptions.headers)
  if (requestOptions.body && !(requestOptions.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (!headers.has('Accept')) headers.set('Accept', defaultAccept)
  const method = (requestOptions.method ?? 'GET').toUpperCase()
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    await ensureCsrfCookie()
    const token = csrfToken()
    if (token && !headers.has('X-XSRF-TOKEN')) headers.set('X-XSRF-TOKEN', token)
  }
  if (includeTenantContext) {
    for (const [key, value] of Object.entries(getTenantHeaders())) {
      if (!headers.has(key)) headers.set(key, value)
    }
  }
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS)
  const callerSignal = requestOptions.signal
  const abortCaller = () => controller.abort()
  callerSignal?.addEventListener('abort', abortCaller, { once: true })

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, { credentials: 'include', ...requestOptions, headers, signal: controller.signal })
  } catch (error) {
    clearTimeout(timeout)
    callerSignal?.removeEventListener('abort', abortCaller)
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError(`Tempo limite excedido ao acessar ${path}.`, undefined, 'network')
    }
    throw new ApiError('Não foi possível conectar ao serviço. Tente novamente.', undefined, 'network')
  }

  if (response.status === 401) {
    clearTimeout(timeout)
    callerSignal?.removeEventListener('abort', abortCaller)
    getStorage()?.removeItem('aquisio_usuario_autenticado')
    window.dispatchEvent(new Event('aquisio:auth-change'))
    const publicPaths = ['/', '/login', '/sobre', '/esqueci-senha', '/redefinir-senha']
    const isSupplierPortal = window.location.pathname.startsWith('/portal/cotacao/')
    if (
      !DIRECT_ACCESS_ENABLED &&
      typeof window !== 'undefined' &&
      !publicPaths.includes(window.location.pathname) &&
      !window.location.pathname.startsWith('/fornecedor') &&
      !isSupplierPortal
    ) {
      window.location.href = '/login'
    }
    throw new Error('Sessão expirada. Por favor, autentique-se novamente.')
  }

  clearTimeout(timeout)
  callerSignal?.removeEventListener('abort', abortCaller)

  if (!response.ok) {
    const errorData = await readResponseBody(response)
    const errorObject = errorData && typeof errorData === 'object' ? errorData as Record<string, any> : null
    const errorsDict = errorObject?.errors && typeof errorObject.errors === 'object'
      ? (errorObject.errors as Record<string, string[] | string>)
      : undefined
    const hasValidationErrors = Boolean(errorsDict && Object.keys(errorsDict).length > 0)
    const responseMessage = typeof errorObject?.message === 'string'
      ? errorObject.message
      : null
    const message = responseMessage
      ?? (hasValidationErrors
        ? 'Revise os campos informados.'
        : response.status >= 500
          ? 'O serviço está temporariamente indisponível.'
          : 'Não foi possível concluir a operação.')
    throw new ApiError(message, response.status, 'http', errorsDict)
  }

  return response
}

export async function apiRequest<T>(path: string, options?: ApiRequestOptions): Promise<T> {
  const response = await executeApiRequest(path, options, 'application/json')
  return (await readResponseBody(response)) as T
}

export async function apiRequestBlob(path: string, options?: ApiRequestOptions): Promise<Blob> {
  const response = await executeApiRequest(path, options, 'application/pdf')
  return await response.blob()
}

async function readResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204 || response.headers.get('Content-Length') === '0') return undefined
  const text = await response.text()
  if (!text.trim()) return undefined
  try {
    return JSON.parse(text) as unknown
  } catch {
    return text
  }
}
