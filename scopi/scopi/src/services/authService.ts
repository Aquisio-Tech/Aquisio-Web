import { API_URL, apiRequest, getAuthToken, setAuthToken } from './api'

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
}

export interface LoginResponse {
  message: string
  token: string
  usuario: UsuarioAutenticado
}

export interface LoginError {
  message: string
  bloqueado?: boolean
  minutos_restantes?: number
  tentativas_restantes?: number
}

const STORAGE_KEY = 'scopi_usuario_autenticado'

export const authService = {
  async login(email: string, senha: string): Promise<UsuarioAutenticado> {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ email, senha }),
    })

    const data = await response.json()

    if (!response.ok) {
      const err: LoginError = {
        message: data.message || 'Falha ao autenticar.',
        bloqueado: data.bloqueado ?? false,
        minutos_restantes: data.minutos_restantes ?? 0,
        tentativas_restantes: data.tentativas_restantes,
      }
      throw err
    }

    if (data.token) {
      setAuthToken(data.token)
    }

    const usuario: UsuarioAutenticado = data.usuario
    localStorage.setItem(STORAGE_KEY, JSON.stringify(usuario))
    window.dispatchEvent(new Event('scopi:auth-change'))
    return usuario
  },

  async solicitarRecuperacao(email: string): Promise<{ message: string }> {
    const response = await fetch(`${API_URL}/auth/esqueci-senha`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ email }),
    })

    const data = await response.json()
    if (!response.ok) {
      throw new Error(data.message || 'Falha ao solicitar recuperação de senha.')
    }

    return data
  },

  async validarToken(token: string): Promise<{ valido: boolean; motivo?: string }> {
    if (!token) {
      return { valido: false, motivo: 'Token não fornecido.' }
    }

    try {
      // OWASP: token NUNCA via GET — somente POST com token no body JSON.
      const response = await fetch(`${API_URL}/auth/validar-token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ token }),
      })
      const data = await response.json()
      return {
        valido: Boolean(data.valido),
        motivo: data.motivo,
      }
    } catch {
      return { valido: false, motivo: 'Erro ao validar token.' }
    }
  },

  async redefinirSenha(token: string, senha: string, confirmacao: string): Promise<{ message: string }> {
    const response = await fetch(`${API_URL}/auth/redefinir-senha`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        token,
        senha,
        senha_confirmacao: confirmacao,
      }),
    })

    const data = await response.json()
    if (!response.ok) {
      throw new Error(data.message || 'Falha ao redefinir senha.')
    }

    return data
  },

  async fetchMe(): Promise<UsuarioAutenticado | null> {
    try {
      const res = await apiRequest<{ usuario: UsuarioAutenticado }>('/auth/me')
      if (res?.usuario) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(res.usuario))
        window.dispatchEvent(new Event('scopi:auth-change'))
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
      setAuthToken(null)
      localStorage.removeItem(STORAGE_KEY)
      window.dispatchEvent(new Event('scopi:auth-change'))
    }
  },

  getUsuario(): UsuarioAutenticado | null {
    try {
      const item = localStorage.getItem(STORAGE_KEY)
      return item ? JSON.parse(item) : null
    } catch {
      return null
    }
  },

  isAuthenticated(): boolean {
    return Boolean(getAuthToken() && this.getUsuario() !== null)
  },
}
