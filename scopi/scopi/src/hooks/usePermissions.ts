import { resolvePermissions } from '../config/permissions'
import type { Permission } from '../types/permissions'
import { useSession } from './useSession'

export function usePermissions() {
  const { user } = useSession()
  const permissions = user ? resolvePermissions(user) : []

  return {
    user,
    role: user?.perfil ?? null,
    permissions,
    can: (permission: Permission) => permissions.includes(permission),
  }
}
