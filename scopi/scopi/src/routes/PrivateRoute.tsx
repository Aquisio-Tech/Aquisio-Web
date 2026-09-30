import { Navigate, Outlet, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { usePermissions } from '../hooks/usePermissions'
import { useSession } from '../hooks/useSession'
import type { Permission } from '../types/permissions'

type PrivateRouteProps = {
  children?: ReactNode
  requiredPermission?: Permission
  permissions?: Permission[]
}

export default function PrivateRoute({ children, requiredPermission, permissions }: PrivateRouteProps) {
  const { isAuthenticated, isLoading } = useSession()
  const { can } = usePermissions()
  const location = useLocation()

  if (isLoading) {
    return <div>Carregando...</div>
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace state={{ from: location.pathname }} />
  }

  const required: Permission[] = [
    ...(requiredPermission ? [requiredPermission] : []),
    ...(permissions ?? []),
  ]

  // TODO(futuro): para exigir permissão por tela, passe requiredPermission na rota.
  // Permissão ausente = permite (não quebra rotas atuais).
  if (required.length > 0 && !required.every((permission) => can(permission))) {
    return <Navigate to="/inicio" replace />
  }

  return children ?? <Outlet />
}
