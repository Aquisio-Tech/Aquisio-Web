import { Navigate, Outlet, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { usePermissions } from '../hooks/usePermissions'
import { useSession } from '../hooks/useSession'
import type { Permission } from '../types/permissions'
import { useTenant } from '../context/TenantContext'

type PrivateRouteProps = {
  children?: ReactNode
  /** Permissão obrigatória. Ausente = nega (deny-by-default) e redireciona para /403. */
  requiredPermission?: Permission
  permissions?: Permission[]
  requiredRole?: 'superadmin'
}

/**
 * Guarda de rota com deny-by-default.
 * - Sempre exige autenticação.
 * - Exige `requiredPermission` (ou `permissions`) explícito; se ausente, nega para /403.
 * - Falha de permissão redireciona para /403 (antes: /inicio, que mascarava 403).
 */
export function RequireAuth({ children }: { children?: ReactNode }) {
  const { isAuthenticated, isLoading, user } = useSession()
  const location = useLocation()
  const { empresas, initialized, loading, error } = useTenant()

  if (isLoading) {
    return (
      <div role="status" aria-live="polite" style={{ padding: 24 }}>
        Carregando...
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace state={{ from: location.pathname }} />
  }

  if (location.pathname !== '/onboarding/empresa' && user?.perfil !== 'superadmin') {
    if (!initialized || loading) return <div role="status" aria-live="polite" style={{ padding: 24 }}>Carregando contexto...</div>
    if (error) return <div role="alert" style={{ padding: 24 }}>Não foi possível determinar o contexto da empresa: {error}</div>
    if (!empresas.some((empresa) => Array.isArray(empresa.estabelecimentos) && empresa.estabelecimentos.length > 0)) return <Navigate to="/onboarding/empresa" replace state={{ from: location.pathname }} />
  }

  return children ?? <Outlet />
}

export default function PrivateRoute({ children, requiredPermission, permissions, requiredRole }: PrivateRouteProps) {
  const { isAuthenticated, isLoading, user } = useSession()
  const { can } = usePermissions()
  const location = useLocation()

  if (isLoading) {
    return (
      <div role="status" aria-live="polite" style={{ padding: 24 }}>
        Carregando...
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace state={{ from: location.pathname }} />
  }

  if (requiredRole && user?.perfil !== requiredRole) {
    return <Navigate to="/403" replace state={{ from: location.pathname }} />
  }

  const required: Permission[] = [
    ...(requiredPermission ? [requiredPermission] : []),
    ...(permissions ?? []),
  ]

  // Deny-by-default: rota sem permissão explícita não pode "permitir por omissão".
  if (required.length === 0) {
    return <Navigate to="/403" replace state={{ from: location.pathname }} />
  }

  if (!required.every((permission) => can(permission))) {
    return <Navigate to="/403" replace state={{ from: location.pathname }} />
  }

  return children ?? <Outlet />
}
