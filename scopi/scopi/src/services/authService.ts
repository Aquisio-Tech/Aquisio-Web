import { apiRequest } from './api'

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
    const response = await fetch('/api/auth/login', {
      method: 'POST',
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

    const usuario: UsuarioAutenticado = data.usuario
    localStorage.setItem(STORAGE_KEY, JSON.stringify(usuario))
    window.dispatchEvent(new Event('scopi:auth-change'))
    return usuario
  },

  async solicitarRecuperacao(email: string): Promise<{ message: string }> {
    const response = await fetch('/api/auth/esqueci-senha', {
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

  async validarToken(token: string): Promise<{ valido: boolean; email?: string; motivo?: string }> {
    if (!token) {
      return { valido: false, motivo: 'Token não fornecido.' }
    }

    try {
      const response = await fetch(`/api/auth/validar-token?token=${encodeURIComponent(token)}`, {
        headers: { Accept: 'application/json' },
      })
      const data = await response.json()
      return {
        valido: Boolean(data.valido),
        email: data.email,
        motivo: data.motivo,
      }
    } catch {
      return { valido: false, motivo: 'Erro ao validar token.' }
    }
  },

  async redefinirSenha(token: string, senha: string, confirmacao: string): Promise<{ message: string }> {
    const response = await fetch('/api/auth/redefinir-senha', {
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

  async logout(): Promise<void> {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
      })
    } finally {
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
    return this.getUsuario() !== null
  },
}
