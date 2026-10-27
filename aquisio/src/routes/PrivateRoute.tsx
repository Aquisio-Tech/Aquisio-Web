import { Navigate, Outlet, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { usePermissions } from '../hooks/usePermissions'
import { useSession } from '../hooks/useSession'
import type { Permission } from '../types/permissions'
import { useTenant } from '../context/TenantContext'
import GlobalLoader from '../components/GlobalLoader'
import { DIRECT_ACCESS_ENABLED } from '../config/directAccess'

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
  const { empresas, empresa, estabelecimento, initialized, loading, error } = useTenant()
  const requiresOperationalContext = ['/solicitacoes', '/cotacoes', '/ordens-compra', '/notas-fiscais'].some((path) => location.pathname === path || location.pathname.startsWith(`${path}/`))

  if (isLoading) {
    return <GlobalLoader />
  }

  if (DIRECT_ACCESS_ENABLED) {
    return children ?? <Outlet />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (location.pathname !== '/onboarding/empresa' && user?.perfil !== 'superadmin') {
    if (!initialized || loading) return <GlobalLoader />
    if (error) return <div role="alert" style={{ padding: 24 }}>Não foi possível determinar o contexto da empresa: {error}</div>
    if (!empresas.some((empresa) => Array.isArray(empresa.estabelecimentos) && empresa.estabelecimentos.length > 0)) return <Navigate to="/onboarding/empresa" replace state={{ from: location.pathname }} />
  }

  if (requiresOperationalContext && (!empresa || !estabelecimento)) {
    if (!initialized || loading) return <GlobalLoader />
    return <div role="alert" style={{ padding: 24 }}>Selecione uma empresa e um estabelecimento para operar.</div>
  }

  return children ?? <Outlet />
}

export default function PrivateRoute({ children, requiredPermission, permissions, requiredRole }: PrivateRouteProps) {
  const { isAuthenticated, isLoading, user } = useSession()
  const { can } = usePermissions()
  const location = useLocation()

  if (isLoading) {
    return <GlobalLoader />
  }

  if (DIRECT_ACCESS_ENABLED) {
    return children ?? <Outlet />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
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
