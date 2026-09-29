import { resolvePermissions } from '../config/permissions'
import type { Permission } from '../types/permissions'
import { useSession } from './useSession'

export function usePermissions() {
  const { user } = useSession()
  const permissions = resolvePermissions(user)

  return {
    user,
    role: user.perfil,
    permissions,
    can: (permission: Permission) => permissions.includes(permission),
  }
}
