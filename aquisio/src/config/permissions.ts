import type { Permission, UserRole } from '../types/permissions'
import { isGerenteDeCompras, type SessionUser } from '../types/session'

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  superadmin: [
    'superadmin.view', 'dashboard.view', 'usuarios.view', 'usuarios.manage',
    'departamentos.view', 'departamentos.manage', 'fornecedores.view', 'fornecedores.manage',
    'produtos.view', 'produtos.manage', 'categorias.view', 'categorias.manage',
    'condicoes.view', 'condicoes.manage', 'unidades.view', 'unidades.manage',
    'solicitacoes.view', 'solicitacoes.create', 'solicitacoes.authorize', 'cotacoes.view',
    'cotacoes.manage', 'ordens.view', 'ordens.manage', 'ordens.authorize', 'notas.view',
    'notas.manage', 'notas.import',
  ],
  administrador: [
    'dashboard.view',
    'usuarios.view', 'usuarios.manage',
    'departamentos.view', 'departamentos.manage',
    'fornecedores.view', 'fornecedores.manage',
    'produtos.view', 'produtos.manage',
    'categorias.view', 'categorias.manage',
    'condicoes.view', 'condicoes.manage',
    'unidades.view', 'unidades.manage',
    'solicitacoes.view', 'solicitacoes.create', 'solicitacoes.authorize',
    'cotacoes.view', 'cotacoes.manage',
    'ordens.view', 'ordens.manage', 'ordens.authorize',
    'notas.view', 'notas.manage', 'notas.import',
  ],
  cadastrador: [
    'dashboard.view',
    'departamentos.view', 'departamentos.manage',
    'fornecedores.view', 'fornecedores.manage',
    'produtos.view', 'produtos.manage',
    'categorias.view', 'categorias.manage',
    'condicoes.view', 'condicoes.manage',
    'unidades.view', 'unidades.manage',
    'solicitacoes.view', 'solicitacoes.create',
  ],
  comprador: [
    'dashboard.view',
    'departamentos.view',
    'fornecedores.view',
    'produtos.view',
    'categorias.view',
    'condicoes.view',
    'unidades.view',
    'solicitacoes.view', 'solicitacoes.create',
    'cotacoes.view', 'cotacoes.manage',
    'ordens.view', 'ordens.manage',
    'notas.view',
  ],
  gerente: [
    'dashboard.view',
    'usuarios.view',
    'departamentos.view',
    'fornecedores.view',
    'produtos.view',
    'categorias.view',
    'condicoes.view',
    'unidades.view',
    'solicitacoes.view', 'solicitacoes.create', 'solicitacoes.authorize',
    'cotacoes.view',
    'ordens.view', 'ordens.authorize',
    'notas.view',
  ],
  contabilidade: [
    'dashboard.view',
    'departamentos.view',
    'fornecedores.view',
    'produtos.view',
    'categorias.view',
    'condicoes.view',
    'unidades.view',
    'solicitacoes.view',
    'cotacoes.view',
    'ordens.view',
    'notas.view', 'notas.manage', 'notas.import',
  ],
  usuario: [
    'dashboard.view',
    'fornecedores.view',
    'produtos.view',
    'solicitacoes.view', 'solicitacoes.create',
  ],
}

const PERMS_GERENTE_COMPRAS: Permission[] = [
  'cotacoes.view',
  'ordens.view',
  'ordens.authorize',
  'notas.view',
]

export function resolvePermissions(user: SessionUser): Permission[] {
  const permissions = new Set(ROLE_PERMISSIONS[user.perfil])

  if (user.eGerenteDoDepartamento) {
    ROLE_PERMISSIONS.gerente.forEach((permission) => permissions.add(permission))
  }

  if (isGerenteDeCompras(user)) {
    PERMS_GERENTE_COMPRAS.forEach((permission) => permissions.add(permission))
  }

  return [...permissions]
}
