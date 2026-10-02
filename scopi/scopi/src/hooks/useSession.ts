import { useEffect, useState } from 'react'
import { authService, type UsuarioAutenticado } from '../services/authService'
import type { UserRole } from '../types/permissions'
import type { SessionUser } from '../types/session'

const VALID_ROLES: UserRole[] = [
  'superadmin',
  'administrador',
  'cadastrador',
  'comprador',
  'gerente',
  'contabilidade',
  'usuario',
]

function toSessionUser(usuario: UsuarioAutenticado | null): SessionUser | null {
  if (!usuario) {
    return null
  }

  const rawPerfil = String(usuario.perfil ?? '').toLowerCase()
  const perfil: UserRole = VALID_ROLES.includes(rawPerfil as UserRole)
    ? (rawPerfil as UserRole)
    : 'usuario'

  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    perfil,
    departamentoId: usuario.departamento?.id ?? 0,
    departamentoCodigo: usuario.departamento?.codigo ?? '',
    eGerenteDoDepartamento: false,
  }
}

export function useSession() {
  const [user, setUser] = useState<SessionUser | null>(() =>
    authService.isAuthenticated() ? toSessionUser(authService.getUsuario()) : null,
  )
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    const sync = () => {
      setIsLoading(false)
      setUser(authService.isAuthenticated() ? toSessionUser(authService.getUsuario()) : null)
    }

    sync()

    // Valida com o backend de forma assíncrona se houver token
    if (authService.isAuthenticated()) {
      authService.fetchMe().catch(() => {
        // Se der 401 ou token inválido, o apiRequest já limpa e redireciona
      })
    }

    window.addEventListener('storage', sync)
    window.addEventListener('scopi:auth-change', sync)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener('scopi:auth-change', sync)
    }
  }, [])

  return {
    user,
    isAuthenticated: user !== null && authService.isAuthenticated(),
    isLoading,
  }
}
