import { API_URL, apiRequest, clearTenantContext, ensureCsrfCookie, getCsrfHeaders } from './api'

export interface UsuarioAutenticado {
  id: number
  nome: string
  email: string
  matricula?: string
  contato?: string
  perfil?: string
  status?: boolean
  departamento?: {
    id: number
    codigo: string
    nome: string
  }
  permissions?: string[]
}

export interface LoginResponse {
  message: string
  usuario: UsuarioAutenticado
}

export interface LoginError {
  message: string
  bloqueado?: boolean
  minutos_restantes?: number
  tentativas_restantes?: number
}

let currentUser: UsuarioAutenticado | null = null

async function safeJson(response: Response): Promise<any> {
  const text = await response.text()
  if (!text.trim()) return {}
  try {
    return JSON.parse(text)
  } catch {
    return { message: `Erro interno no servidor (HTTP ${response.status}). Tente novamente mais tarde.` }
  }
}

export const authService = {
  async login(email: string, senha: string): Promise<UsuarioAutenticado> {
    clearTenantContext()
    await ensureCsrfCookie()
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...getCsrfHeaders(),
      },
      body: JSON.stringify({ email, senha }),
    })

    const data = await safeJson(response)

    if (!response.ok) {
      const err: LoginError = {
        message: data.message ?? (data.bloqueado ? 'Acesso temporariamente bloqueado. Tente novamente mais tarde.' : 'E-mail ou senha inválidos.'),
        bloqueado: data.bloqueado ?? false,
        minutos_restantes: data.minutos_restantes ?? 0,
        tentativas_restantes: data.tentativas_restantes,
      }
      throw err
    }

    const usuario: UsuarioAutenticado = { ...data.usuario, permissions: data.permissions ?? [] }
    currentUser = usuario
    window.dispatchEvent(new Event('aquisio:auth-change'))
    return usuario
  },

  async solicitarRecuperacao(email: string): Promise<{ message: string }> {
    await ensureCsrfCookie()
    const response = await fetch(`${API_URL}/auth/esqueci-senha`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...getCsrfHeaders(),
      },
      body: JSON.stringify({ email }),
    })

    const data = await safeJson(response)
    if (!response.ok) {
      throw new Error('Não foi possível solicitar a recuperação de senha.')
    }

    return data
  },

  async validarToken(token: string): Promise<{ valido: boolean; motivo?: string }> {
    if (!token) {
      return { valido: false, motivo: 'Token não fornecido.' }
    }

    try {
      // OWASP: token NUNCA via GET — somente POST com token no body JSON.
      await ensureCsrfCookie()
      const response = await fetch(`${API_URL}/auth/validar-token`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...getCsrfHeaders(),
        },
        body: JSON.stringify({ token }),
      })
      const data = await safeJson(response)
      if (response.status === 429) {
        return {
          valido: false,
          motivo: 'Muitas tentativas em sequência. Aguarde alguns segundos e recarregue a página.',
        }
      }
      return {
        valido: Boolean(data.valido),
        motivo: data.motivo || data.message,
      }
    } catch {
      return { valido: false, motivo: 'Erro ao validar token.' }
    }
  },

  async redefinirSenha(token: string, senha: string, confirmacao: string): Promise<{ message: string }> {
    await ensureCsrfCookie()
    const response = await fetch(`${API_URL}/auth/redefinir-senha`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...getCsrfHeaders(),
      },
      body: JSON.stringify({
        token,
        senha,
        senha_confirmacao: confirmacao,
      }),
    })

    const data = await safeJson(response)
    if (!response.ok) {
      const validationErrors = data?.errors && typeof data.errors === 'object'
        ? Object.values(data.errors as Record<string, unknown[]>).flat().find((msg): msg is string => typeof msg === 'string' && msg.trim().length > 0)
        : undefined
      throw new Error(validationErrors || data?.message || 'Não foi possível redefinir a senha. Verifique o link e tente novamente.')
    }

    return data
  },

  async alterarSenha(senhaAtual: string, novaSenha: string, novaSenhaConfirmacao: string): Promise<{ message: string }> {
    return await apiRequest<{ message: string }>('/auth/alterar-senha', {
      method: 'POST',
      body: JSON.stringify({
        senha_atual: senhaAtual,
        nova_senha: novaSenha,
        nova_senha_confirmacao: novaSenhaConfirmacao,
      }),
    })
  },

  async fetchMe(): Promise<UsuarioAutenticado | null> {
    try {
      const res = await apiRequest<{ usuario: UsuarioAutenticado; permissions?: string[] }>('/auth/me')
      if (res?.usuario) {
        currentUser = { ...res.usuario, permissions: res.permissions ?? [] }
        window.dispatchEvent(new Event('aquisio:auth-change'))
        return res.usuario
      }
      return null
    } catch {
      return null
    }
  },

  async logout(): Promise<void> {
    try {
      await apiRequest('/auth/logout', {
        method: 'POST',
      }).catch(() => null)
    } finally {
      clearTenantContext()
      currentUser = null
      window.dispatchEvent(new Event('aquisio:auth-change'))
    }
  },

  getUsuario(): UsuarioAutenticado | null {
    return currentUser
  },

  isAuthenticated(): boolean {
    return currentUser !== null
  },
}
