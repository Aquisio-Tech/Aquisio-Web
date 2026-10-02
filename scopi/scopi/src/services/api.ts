export const TOKEN_STORAGE_KEY = 'scopi_auth_token'
export const API_URL = import.meta.env.VITE_API_URL ?? '/api'
const TENANT_STORAGE_KEY = 'scopi_tenant_context'

function getTenantHeaders(): Record<string, string> {
  try {
    const context = JSON.parse(localStorage.getItem(TENANT_STORAGE_KEY) ?? 'null')
    return {
      ...(context?.empresaId ? { 'X-Empresa-Id': String(context.empresaId) } : {}),
      ...(context?.estabelecimentoId ? { 'X-Estabelecimento-Id': String(context.estabelecimentoId) } : {}),
    }
  } catch { return {} }
}

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token)
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
    }
  } catch {
    // Ignore storage quota or permission errors
  }
}

export async function apiRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getAuthToken()

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...getTenantHeaders(),
    ...((options?.headers as Record<string, string>) || {}),
  }

  const response = await fetch(`${API_URL}${path}`, {
    credentials: 'include',
    ...options,
    headers,
  })

  if (response.status === 401) {
    setAuthToken(null)
    localStorage.removeItem('scopi_usuario_autenticado')
    window.dispatchEvent(new Event('scopi:auth-change'))
    if (
      typeof window !== 'undefined' &&
      window.location.pathname !== '/' &&
      !window.location.pathname.startsWith('/fornecedor')
    ) {
      window.location.href = '/'
    }
    throw new Error('Sessão expirada. Por favor, autentique-se novamente.')
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => null)
    const validationMessages = errorData?.errors ? Object.values(errorData.errors).flat().join(' ') : ''
    const message = validationMessages || errorData?.message || `API error: ${response.status}`
    throw new Error(message)
  }

  return response.json() as Promise<T>
}
